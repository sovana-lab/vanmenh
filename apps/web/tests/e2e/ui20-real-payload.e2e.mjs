import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const base = process.env.UI20_BASE_URL || 'http://127.0.0.1:4186';
const browser = await chromium.launch({ headless: true, executablePath: resolveChromiumExecutable() });
const path = '/vi/east#g=male&loc=H%C3%A0+N%E1%BB%99i&step=3';
const axiom = JSON.parse(await readFile(new URL('../../../../node_modules/sovana-geo-time/data/specs/axioms/bazi.json', import.meta.url)));
const stems = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
let requestBody;
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    const page = await context.newPage();
    const response = page.waitForResponse(r => r.url().includes('/api/chart/bundle') && r.status() === 200);
    await page.goto(base + path + '&y=1994&m=6&d=4&hmode=EXACT_TIME&h=4&min=0&hs=entered');
    const res = await response;
    requestBody = res.request().postDataJSON();
    const data = await res.json();
    assert.equal(data.bazi.pillars[1].branchVi, 'Tỵ');
    assert.equal(data.bazi.pillars[1].hiddenStems[0].stemVi, 'Bính');
    assert.equal(data.bazi.pillars[1].hiddenStems[0].tenGodVi, 'Chính Quan');
    assert.equal(data.bazi.pillars[1].tenGodStemVi, 'Thiên Ấn');
    const p = data.activeSheet.palacesByBranch.find(palace => palace.palaceName === 'Quan Lộc');
    assert.equal(p.branchVi, 'Mùi');
    assert.equal(p.majorStars[0].name, 'Thiên Tướng');
    assert.equal(p.majorStars[0].brightness, 'Đắc');
    const comparison = page.getByTestId('career-source-comparison');
    await comparison.waitFor({ timeout: 20000 });
    assert.match(await comparison.innerText(), /Chính Quan \(Bính\).*Thiên Ấn \(Kỷ\).*Tử Bình Chân Thuyên.*chưa đủ để kết luận/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    const negativePage = await context.newPage();
    const negativeResponse = negativePage.waitForResponse(r => r.url().includes('/api/chart/bundle') && r.status() === 200);
    await negativePage.goto(base + path + '&y=1995&m=1&d=24&hmode=EXACT_TIME&h=8&min=0&hs=entered');
    const negative = await (await negativeResponse).json();
    assert.notEqual(negative.bazi.pillars[1].hiddenStems[0].tenGodVi, 'Chính Quan');
    await negativePage.getByTestId('plain-life-card-su-nghiep').waitFor({ timeout: 20000 });
    assert.equal(await negativePage.getByTestId('career-source-comparison').count(), 0);
    await negativePage.close();
    const dateTexts = [];
    const placeholderHours = [];
    for (const hour of [0, 8, 23]) {
      const datePage = await context.newPage();
      const dateResponse = datePage.waitForResponse(r => r.url().includes('/api/chart/bundle') && r.status() === 200);
      await datePage.goto(base + path + `&y=1994&m=6&d=4&hmode=UNKNOWN&h=${hour}&min=0`);
      placeholderHours.push((await dateResponse).request().postDataJSON().birthInput.hour);
      const date = datePage.getByTestId('plain-reading-view');
      await datePage.getByTestId('plain-three-pillars').waitFor({ timeout: 20000 });
      dateTexts.push(await date.innerText());
      assert.equal(await datePage.getByTestId('career-source-comparison').count(), 0);
      await datePage.close();
    }
    assert.equal(new Set(dateTexts).size, 1, 'date-only reading must not depend on placeholder hour');
    assert.deepEqual(placeholderHours, [0, 8, 23], 'exercise distinct placeholder inputs');
    await context.close();
  }
  // One mid-month sample per solar month: assert the complete order and weights
  // emitted by the unmodified endpoint against the actual packaged axiom.
  const branches = new Set();
  for (let month = 1; month <= 12; month++) {
    const body = structuredClone(requestBody);
    Object.assign(body.birthInput, { year: 1995, month, day: 15, hour: 8, name: '', id: 'synthetic' });
    const response = await fetch(base + '/api/chart/bundle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal(response.status, 200);
    const data = await response.json();
    const branch = data.temporal.pillars.baziMonthPillar.branchIndex;
    branches.add(branch);
    const expected = axiom.hiddenStemsByBranch[String(branch)].map(h => [stems[h.stemIndex], h.weightBps / 10]);
    assert.deepEqual(data.bazi.pillars[1].hiddenStems.map(h => [h.stemVi, h.weightPct]), expected);
  }
  assert.equal(branches.size, 12);
  console.log('UI-20 actual endpoint: 2/2 matching, 2/2 unrelated, 6/6 date-only placeholders; 12/12 month-branch stem orders');
} finally { await browser.close(); }
