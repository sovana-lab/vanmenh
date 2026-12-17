import assert from 'node:assert/strict';
import net from 'node:net';
import { chromium } from 'playwright';
import { fillBirthProfile, openUnknownHourReading, resolveChromiumExecutable, startServeE2E, killProcessTree } from './tiers/_helpers.mjs';
const server = net.createServer(); await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port; await new Promise(r => server.close(r));
const local = await startServeE2E(port);
const browser = await chromium.launch({headless:true, executablePath:resolveChromiumExecutable()});
try {
 for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  for (const profile of [{day:24,month:1,year:1995,hour:8},{day:15,month:5,year:1995,hour:20}]) {
   const context=await browser.newContext({viewport}); const page=await context.newPage();
   await page.goto(local.baseUrl+'/vi/east');
   await fillBirthProfile(page, {...profile, minute:0, hourCertaintyMode:'EXACT_TIME',birthLocation:'Hà Nội'});
   await page.getByRole('button',{name:/Lập lá số/i}).first().click();
   const topic=page.getByTestId('plain-life-card-su-nghiep'); await topic.waitFor({timeout:15000});
   assert.equal(await topic.evaluate(el=>el.tagName),'SECTION');
   assert.equal(await page.getByTestId('life-card-sheet').count(),0);
   const text=await topic.innerText(); console.log(JSON.stringify({viewport,profile,topic:text}));
   await topic.getByTestId('life-card-basis-toggle').click(); assert.ok(await topic.getByTestId('life-card-basis-content').isVisible());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth),true);
   await context.close();
  }
  const context=await browser.newContext({viewport}); const page=await context.newPage();
  await page.goto(local.baseUrl+'/vi/east');
  await fillBirthProfile(page,{day:20,month:5,year:1990,hourCertaintyMode:'UNKNOWN',birthLocation:'Hà Nội'});
  const reading=await openUnknownHourReading(page); console.log(JSON.stringify({viewport,unknown:await reading.innerText()}));
  assert.equal(await page.getByTestId('plain-life-card-su-nghiep').count(),0); await context.close();
 }
} finally { await browser.close(); killProcessTree(local.proc); }

