import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';
const origin=process.env.UI20_BASE_URL || 'http://127.0.0.1:4191'; const browser=await chromium.launch({headless:true,executablePath:resolveChromiumExecutable()});
try {
  for(const theme of ['son-mai','hoang-giay']) for(const [width,height] of [[1440,900],[1280,800],[390,844],[360,800]]) {
    const context=await browser.newContext({viewport:{width,height}});await context.addInitScript(value => localStorage.setItem('vanmenh.theme.v5',value),theme);await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const page=await context.newPage(); await page.goto(origin+'/vi/east#g=male&y=1995&m=3&d=4&h=16&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&min=0&hs=entered');
    await page.getByTestId('plain-reading-view').waitFor({timeout:20000}); await page.getByTestId('studio-utility-menu-btn').click(); await page.getByTestId('studio-utility-glossary-btn').click();
    await page.getByTestId('glossary-search-input').fill('Thiên Mã'); await page.getByTestId('glossary-card-phu-tinh-thien-ma').waitFor();
    const results=await new AxeBuilder({page}).analyze(); const failures=results.violations.filter(v=>['critical','serious'].includes(v.impact)); if(failures.length) console.log(JSON.stringify(failures.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})))); assert.deepEqual(failures.map(v=>v.id),[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));console.log(theme,width,'pass');await context.close();
  }
} finally { await browser.close(); }
