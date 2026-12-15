import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const origin=process.env.UI20_BASE_URL||'http://127.0.0.1:4193';
const browser=await chromium.launch({headless:true,executablePath:resolveChromiumExecutable()});
let passed=0;
try {
  for(const theme of ['son-mai','hoang-giay']) for(const [width,height] of [[1440,900],[1280,800],[390,844],[360,800]]) {
    const context=await browser.newContext({viewport:{width,height}});
    await context.addInitScript(value=>localStorage.setItem('vanmenh.theme.v5',value),theme);
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    await page.goto(origin+'/vi/east#g=male&y=1995&m=3&d=15&h=8&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&min=0&hs=entered');
    await page.getByTestId('plain-reading-view').waitFor({timeout:20000});
    await page.getByTestId('studio-utility-menu-btn').click(); await page.getByTestId('studio-utility-glossary-btn').click();
    await page.getByTestId('glossary-search-input').fill('Lộc Tồn');
    await page.getByTestId('glossary-card-phu-tinh-loc-ton').getByTestId('glossary-focus-palace-note').waitFor();
    const results=await new AxeBuilder({page}).analyze();
    assert.deepEqual(results.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id),[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    passed++; await context.close();
  }
  console.log(`Chapter batch glossary Axe/overflow: ${passed}/8`);
} finally { await browser.close(); }
