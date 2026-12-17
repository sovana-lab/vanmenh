import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const base = process.env.UI20_BASE_URL || 'http://127.0.0.1:4189';
const browser = await chromium.launch({ headless: true, executablePath: resolveChromiumExecutable() });
let findings = 0;
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto(base + '/vi/east#g=male&y=1995&m=1&d=24&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&h=8&min=0&hs=entered');
    await page.getByTestId('plain-life-card-su-nghiep').waitFor({ timeout: 20000 });
    let found = false;
    for (const topic of ['su-nghiep', 'tien-bac', 'tinh-cam', 'suc-khoe']) {
      const card = page.getByTestId(`plain-life-card-${topic}`);
      await card.getByTestId('life-card-basis-toggle').click();
      const evidence = card.getByTestId('life-card-basis-content');
      if (await evidence.getByText('Diễn giải và nguồn').count()) {
        const group = evidence.getByText('Diễn giải và nguồn').locator('..');
        assert.match(await group.innerText(), /không phải nguyên văn/);
        const citation = group.locator('div').filter({ has: page.getByText(/^Nguồn:/) }).first();
        const content = await citation.locator('p').allTextContents();
        assert.equal(content.length, 2);
        assert.ok(content[0].trim().length > 0);
        assert.match(content[1], /^Nguồn: .+/);
        assert.doesNotMatch(content[0], /^[“"']|[”"']$/);
        assert.equal(await evidence.locator('blockquote, q').count(), 0);
        assert.equal(await evidence.getByText('Trích dẫn cổ thư').count(), 0);
        console.log(`viewport ${width}, topic ${topic}: source-linked interpretation`);
        found = true; break;
      }
    }
    assert.ok(found, `no provenance content for synthetic fixture at ${width}`);
    findings++;
    await context.close();
  }
  console.log(`Loopback provenance: ${findings}/2`);
} finally { await browser.close(); }
