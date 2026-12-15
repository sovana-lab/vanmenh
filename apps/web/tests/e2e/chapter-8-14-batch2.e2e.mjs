import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const origin = process.env.UI20_BASE_URL || 'http://127.0.0.1:4193';
const cases = [
  { id:'loc-work', date:'m=3&d=15&h=8', term:'Lộc Tồn', card:'loc-ton', palace:'Quan Lộc', expected:/tổ chức.*8\.18/s, real:true },
  { id:'loc-love', date:'m=3&d=15&h=20', term:'Lộc Tồn', card:'loc-ton', palace:'Phu Thê', expected:/thời điểm kết hôn.*14\.23/s, real:true },
  { id:'phuc-love', date:'m=3&d=15&h=16', term:'Phục Binh', card:'phuc-binh', palace:'Phu Thê', expected:/quen biết.*14\.26/s, real:true },
  { id:'sat-work', date:'m=6&d=15&h=20', term:'Thất Sát', card:'that-sat', palace:'Quan Lộc', expected:/trở ngại đi kèm.*8\.13/s, real:true },
  { id:'sat-love', date:'m=5&d=15&h=4', palace:'Phu Thê', real:true },
  { id:'sat-borrowed', term:'Thất Sát', card:'that-sat' },
  { id:'sat-unknown', term:'Thất Sát', card:'that-sat' },
  { id:'sat-love-borrowed' },
  { id:'pair-work', date:'m=6&d=15&h=18', term:'Văn Xương', card:'van-xuong', palace:'Quan Lộc', expected:/văn chương.*8\.15/s, real:true },
  { id:'pair-love', year:1994, date:'m=12&d=15&h=6', term:'Văn Xương', card:'van-xuong', palace:'Phu Thê', expected:/hòa hợp.*14\.16/s, real:true },
  { id:'ho-tau-real', year:1992, date:'m=3&d=15&h=6', term:'Bạch Hổ', card:'bach-ho', palace:'Quan Lộc', expected:/ngoại ngữ.*8\.39/s, real:true },
  { id:'ho-tau', term:'Bạch Hổ', card:'bach-ho', expected:/ngoại ngữ.*8\.39/s },
  { id:'missing', term:'Bạch Hổ', card:'bach-ho' },
  { id:'borrowed', term:'Bạch Hổ', card:'bach-ho' },
  { id:'unknown', term:'Bạch Hổ', card:'bach-ho' },
  { id:'wrong-palace', term:'Bạch Hổ', card:'bach-ho' },
];
const browser = await chromium.launch({ headless:true, executablePath:resolveChromiumExecutable() });
let passed=0, realCount=0;
try {
  for(const width of [1440,390]) for(const test of cases) {
    const context=await browser.newContext({ viewport:{width,height:width===390?844:900} });
    await context.route('**/*', route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    if(!test.real) await context.route('**/api/chart/bundle',async route=>{
      if(new URL(route.request().url()).origin!==origin) return route.abort();
      const response=await route.fetch(); const body=await response.json(); const palaces=body.activeSheet.palacesByBranch;
      for(const p of palaces){ p.minorStars=p.minorStars.filter(s=>!['Bạch Hổ','Tấu Thư','Kình Dương','Hóa Kỵ'].includes(s.name)); for(const s of [...p.majorStars,...p.minorStars])if(s.sihuaTransform==='Hóa Kỵ')s.sihuaTransform=null; }
      const desired=test.id==='wrong-palace'?'Tài Bạch':test.id==='sat-love-borrowed'?'Phu Thê':'Quan Lộc';
      const branch=test.id==='sat-borrowed'||test.id==='sat-unknown'?2:1;
      const target=palaces[branch], old=palaces.find(p=>p.palaceName===desired);
      [target.palaceName,old.palaceName]=[old.palaceName,target.palaceName]; target.tuanTrung=false; target.trietLo=false; target.borrowedMajorStars=[];
      const star=name=>({name,isMajor:false,elementVi:'Kim',brightness:null,sihuaTransform:null});
      if(test.id.startsWith('sat-')) {
        const sat={...star('Thất Sát'),isMajor:true,brightness:test.id==='sat-love-borrowed'?'Đắc':'Miếu'};
        target.voChinhDieu=false; target.minorStars=[];
        target.majorStars=test.id==='sat-unknown'?[sat]:test.id==='sat-love-borrowed'?[{...star('Liêm Trinh'),isMajor:true,brightness:'Đắc'}]:[];
        if(test.id!=='sat-unknown')target.borrowedMajorStars=[sat];
      } else {
        target.minorStars.push(star('Bạch Hổ'));
        if(!['missing','borrowed'].includes(test.id))target.minorStars.push(star('Tấu Thư'));
        if(test.id==='borrowed')target.borrowedMajorStars=[{...star('Tấu Thư'),isMajor:true}];
      }
      if(test.id==='unknown'||test.id==='sat-unknown')body.effectiveShichenBranch=null;
      await route.fulfill({response,json:body});
    });
    const page=await context.newPage(); const response=page.waitForResponse(r=>r.url().includes('/api/chart/bundle')&&r.status()===200);
    const date=test.date||'m=1&d=24&h=8';
    await page.goto(origin+`/vi/east#g=male&y=${test.year||1995}&${date}&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&min=0&hs=entered`);
    const payload=await (await response).json(); await page.getByTestId('plain-reading-view').waitFor({timeout:20000});
    if(test.real){
      realCount++; const p=payload.activeSheet.palacesByBranch.find(x=>x.palaceName===test.palace);
      if(test.id==='sat-work') assert.ok(p.majorStars.some(s=>s.name==='Thất Sát'&&s.brightness==='Miếu'));
      else if(test.id==='sat-love') { assert.equal(p.branchVi,'Sửu'); assert.ok(p.majorStars.some(s=>s.name==='Thất Sát'&&s.brightness==='Đắc')); assert.ok(p.majorStars.some(s=>s.name==='Liêm Trinh')); }
      else { assert.ok(p.minorStars.some(s=>s.name===test.term)); if(test.id.startsWith('pair-')) assert.ok(p.minorStars.some(s=>s.name==='Văn Khúc')); if(test.id==='ho-tau-real') assert.ok(p.minorStars.some(s=>s.name==='Tấu Thư')); }
    }
    if(test.id==='sat-love'||test.id==='sat-love-borrowed') {
      const card=page.getByTestId('plain-life-card-tinh-cam');
      if(test.id==='sat-love') assert.match(await card.innerText(),/cam kết|gắn bó/i);
      else assert.match(await card.innerText(),/Chưa đủ căn cứ/);
      await card.getByTestId('life-card-basis-toggle').click();
      const basis=await card.getByTestId('life-card-basis-content').innerText();
      if(test.id==='sat-love') assert.match(basis,/14\.2/); else assert.doesNotMatch(basis,/14\.2/);
    } else {
      await page.getByTestId('studio-utility-menu-btn').click(); await page.getByTestId('studio-utility-glossary-btn').click();
      await page.getByTestId('glossary-search-input').fill(test.term);
      const category=test.card==='that-sat'?'chinh-tinh':'phu-tinh';
      const note=page.getByTestId(`glossary-card-${category}-${test.card}`).getByTestId('glossary-focus-palace-note');
      if(test.expected)assert.match(await note.innerText(),test.expected);else assert.equal(await note.count(),0,test.id);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    passed++; await context.close();
  }
  console.log(`Chapter 8/14 batch 2 browser: ${passed}/32, unmodified endpoint ${realCount}/16`);
} finally { await browser.close(); }
