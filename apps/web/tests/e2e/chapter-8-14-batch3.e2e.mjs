import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';
const base=process.env.UI20_BASE_URL||'http://127.0.0.1:4194';
assert.equal(new URL(base).protocol, 'http:');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'loopback only');
const cases=[
 {id:'sat-real',term:'Thất Sát',card:'that-sat',category:'chinh-tinh',date:'m=7&d=15&h=6',yes:'14.13',real:true},
 {id:'dong',term:'Thiên Đồng',card:'thien-dong',category:'chinh-tinh',yes:'8.3'},
 {id:'sat',term:'Thất Sát',card:'that-sat',category:'chinh-tinh',yes:'14.13'},
 {id:'quang',term:'Ân Quang',card:'an-quang',category:'phu-tinh',yes:'14.28'},
 {id:'sat-wrong',term:'Thất Sát',card:'that-sat',category:'chinh-tinh'},
 {id:'sat-borrowed',term:'Thất Sát',card:'that-sat',category:'chinh-tinh'},
 {id:'dong-wrong',term:'Thiên Đồng',card:'thien-dong',category:'chinh-tinh'},
 {id:'quang-missing',term:'Ân Quang',card:'an-quang',category:'phu-tinh'},
 {id:'quang-borrowed',term:'Ân Quang',card:'an-quang',category:'phu-tinh'},
 {id:'sat-unknown',term:'Thất Sát',card:'that-sat',category:'chinh-tinh'},
 {id:'bazi-counter',date:'m=6&d=4&h=4',year:1994,real:true}
];
const browser=await chromium.launch({headless:true,executablePath:resolveChromiumExecutable()});let pass=0,real=0;
try { for(const width of [1440,390]) for(const t of cases){
 const context=await browser.newContext({viewport:{width,height:width===390?844:900}});
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 if(!t.real) await context.route('**/api/chart/bundle',async r=>{
  if(new URL(r.request().url()).origin!==base)return r.abort();
  const response=await r.fetch(), body=await response.json(), ps=body.activeSheet.palacesByBranch;
  const isDong=t.id.startsWith('dong'), isQuang=t.id.startsWith('quang');
  const palace=isDong?'Quan Lộc':'Phu Thê', target=ps[isDong?5:2], old=ps.find(p=>p.palaceName===palace);
  [old.palaceName,target.palaceName]=[target.palaceName,old.palaceName];
  for(const p of ps){p.majorStars=[];p.minorStars=[];p.borrowedMajorStars=[];}
  Object.assign(target,{voChinhDieu:false,tuanTrung:false,trietLo:false});
  const star=(name,isMajor=false)=>({name,isMajor,elementVi:'Kim',brightness:null,sihuaTransform:null});
  if(isQuang){target.minorStars=[star('Ân Quang')];if(t.id==='quang')target.minorStars.push(star('Thiên Quý')); if(t.id==='quang-borrowed')target.borrowedMajorStars=[star('Thiên Quý',true)];}
  else if(t.id==='sat-borrowed') target.borrowedMajorStars=[star('Thất Sát',true)];
  else target.majorStars=[star(isDong?'Thiên Đồng':'Thất Sát',true)];
  if(t.id==='sat-wrong')target.branchVi='Tý';if(t.id==='dong-wrong')target.branchVi='Mão';if(t.id==='sat-unknown')body.effectiveShichenBranch=null;
  await r.fulfill({response,json:body});
 });
 const page=await context.newPage(), response=page.waitForResponse(r=>r.url().includes('/api/chart/bundle')&&r.status()===200);
 await page.goto(base+`/vi/east#g=male&loc=H%C3%A0+N%E1%BB%99i&step=3&y=${t.year||1995}&${t.date||'m=1&d=24&h=8'}&hmode=EXACT_TIME&min=0&hs=entered`);
 const data=await (await response).json(); await page.getByTestId('plain-reading-view').waitFor({timeout:20000});
 if(t.real)real++;
 if(t.id==='sat-real') {const p=data.activeSheet.palacesByBranch.find(x=>x.palaceName==='Phu Thê'); assert.equal(p.branchVi,'Dần');assert.equal(p.majorStars.length,1);assert.equal(p.majorStars[0].name,'Thất Sát');}
 if(t.id==='bazi-counter') {
  const b=data.bazi;assert.equal(b.pillars[1].hiddenStems[0].tenGodVi,'Chính Quan');assert.equal(b.pillars[1].tenGodStemVi,'Thiên Ấn');
  assert.ok(b.interactions.branchInteractions.some(x=>x.kind==='TAM_HINH'&&x.positions.includes('month')&&x.positions.includes('hour')));
  assert.ok(b.interactions.branchInteractions.some(x=>x.kind==='LUC_HAI'&&x.positions.includes('month')&&x.positions.includes('hour')));
  assert.equal(b.phuUcDungThan.method,'PHU_UC');
  const note=await page.getByTestId('career-source-comparison').innerText(); assert.match(note,/chưa đủ để kết luận/);assert.doesNotMatch(note,/hai hệ đồng thuận/i);
 } else {
  await page.getByTestId('studio-utility-menu-btn').click();await page.getByTestId('studio-utility-glossary-btn').click();await page.getByTestId('glossary-search-input').fill(t.term);
  const note=page.getByTestId(`glossary-card-${t.category}-${t.card}`).getByTestId('glossary-focus-palace-note');
  if(t.yes)assert.ok((await note.innerText()).includes(t.yes),t.id); else assert.equal(await note.count(),0,t.id);
 }
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));pass++;await context.close();
} console.log(`Batch 3 browser ${pass}/22; unmodified synthetic ${real}/4`); } finally {await browser.close();}
