import { beforeAll, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { computeExpertPalaceScores as standalone, CAT_AUX_STARS, SAT_AUX_STARS } from 'sovana-solver';
import { computePastThreeYears } from '../../api/_lib/expertScoring.js';
import { palaceContext } from '../../shared/palaceContext.js';
import { castZiweiChart } from 'sovana-kernel';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { computeExpertPalaceScores,scoreTierFromNumber } from '../../api/_lib/expertScoring.js';
import { vanmenhWasm } from '../../api/_lib/wasmDispatch.js';
import type { ExpertPalaceScore } from '../../api/_lib/expertTypes.js';

beforeAll(async () => { await ensureServerDataReady(); });
function fixture() {
  const temporal=normalizeBirthTemporal({year:1995,month:6,day:15,hour:0,minute:30,
    location:'Hà Nội',calendarMode:'VN_HISTORICAL',leapMonthPolicy:'keep',lateZiPolicy:'next-day'});
  return castZiweiChart(temporal,'male','nam-phai',2026);
}
const raw=(sheet:ReturnType<typeof fixture>) =>
  vanmenhWasm<ExpertPalaceScore[]>('scoring.expertPalaceScores',sheet);

function expectGen13CalibratedContract(row: ExpertPalaceScore) {
  expect(row.score).toBeGreaterThanOrEqual(25);
  expect(row.score).toBeLessThanOrEqual(98);
  expect(row.tierVi).toBe(scoreTierFromNumber(row.score));
  expect(row.breakdown).toBeDefined();
  expect(row.breakdown).toMatchObject({
    majorBase: expect.any(Number),
    catBonus: expect.any(Number),
    satPenalty: expect.any(Number),
    tuanTrietAdj: expect.any(Number),
    tamPhuongGiapAdj: expect.any(Number),
    factorsVi: expect.any(Array),
  });
  expect(row.annualBreakdown).toBeDefined();
  expect(row.annualBreakdown).toMatchObject({
    lnSihua: expect.any(Number),
    dhSihua: expect.any(Number),
    luuDongTinh: expect.any(Number),
    hanPalaceHit: expect.any(Number),
    labelVi: expect.any(String),
    triggersVi: expect.any(Array),
  });
  expect(row.annualScore).toBe(Math.max(25, Math.min(98, row.score + (row.annualDelta ?? 0))));
}

it('scores all silos via the Gen-13 calibrated 17-prop contract (with breakdown & annualBreakdown)',()=>{
  const sheet=fixture();
  for(const silo of ['nam-phai','toan-thu','bac-phai-phi-tinh'] as const) {
    const other={...sheet,silo};
    const scores=computeExpertPalaceScores(other);
    expect(scores).toHaveLength(12);
    for(const row of scores) {
      expectGen13CalibratedContract(row);
    }
    expect(scores).toEqual(computeExpertPalaceScores(other));
  }
});

it('keeps direct malefics visible even with bright majors and several helpers',()=>{
  const sheet=structuredClone(fixture());
  const p=sheet.palaces.find(p=>p.palaceName==='Phu Thê')!;
  const major=sheet.palaces.flatMap(x=>x.majorStars)[0]!;
  const minor=sheet.palaces.flatMap(x=>x.minorStars)[0]!;
  p.voChinhDieu=false;
  p.majorStars=[{...major,name:'Tử Vi',brightness:'Miếu',sihuaTransform:'Hóa Lộc'}];
  p.minorStars=['Tả Phụ','Hữu Bật','Thiên Khôi','Kình Dương'].map(name=>({...minor,name,brightness:'Đắc',sihuaTransform:null}));
  const out=computeExpertPalaceScores(sheet)[p.branchIndex]!;
  expectGen13CalibratedContract(out);
  expect(out.satStars).toContain('Kình Dương');
  expect(out.breakdown!.satPenalty).toBeLessThan(0);
  expect(out.catTrungTangSatVi).toContain('Kình Dương');
  expect(out.summaryVi).toContain('Kình Dương');
  expect(out.summaryVi).not.toMatch(/đầu chậm|nền tảng sáng/);
});

it('applies local malefic and obstruction penalties without manufacturing a bonus or mutating the chart',()=>{
  const sheet=structuredClone(fixture());
  const p=sheet.palaces[1]!;
  p.palaceName='Tài Bạch';
  p.voChinhDieu=false;
  p.minorStars=[];
  const major=sheet.palaces.flatMap(x=>x.majorStars)[0]!;
  p.majorStars=['Thái Âm','Thái Dương'].map(name=>({...major,name,brightness:'Đắc',sihuaTransform:null}));
  p.trietLo=p.tuanTrung=false;
  const baseline=computeExpertPalaceScores(sheet)[1]!;
  p.majorStars[0]!.sihuaTransform='Hóa Kỵ';
  p.tuanTrung=true;
  const snapshot=structuredClone(sheet);
  const out=computeExpertPalaceScores(sheet);
  expect(sheet).toEqual(snapshot);
  expectGen13CalibratedContract(out[1]!);
  expect(out[1]!.score).toBeLessThan(baseline.score);
  expect(out[1]!.breakdown!.satPenalty).toBeLessThan(0);
  expect(out[1]!.breakdown!.tuanTrietAdj).toBeLessThanOrEqual(0);
  expect(out[1]!.tuanTrietFlags).toContain('Tuần');
  expect(out[1]!.satStars).toContain('Hóa Kỵ');
  expect(out[1]!.summaryVi).toContain('Hóa Kỵ');
});

it('does not reward an adverse obstruction on a dim marriage palace',()=>{
  const sheet=structuredClone(fixture());
  const p=sheet.palaces.find(p=>p.palaceName==='Phu Thê')!;
  const major=sheet.palaces.flatMap(x=>x.majorStars)[0]!;
  p.majorStars=[{...major,name:'Phá Quân',brightness:'Hãm',sihuaTransform:null}];
  p.minorStars=[];
  p.voChinhDieu=p.tuanTrung=p.trietLo=false;
  const base=computeExpertPalaceScores(sheet)[p.branchIndex]!;
  p.trietLo=true;
  const result=computeExpertPalaceScores(sheet)[p.branchIndex]!;
  expect(result.score).toBeLessThanOrEqual(base.score);
  expect(result.annualDelta).toBe(base.annualDelta);
});

it('matches standalone WASM parity and keeps calibrated pastYears aligned with palaceScores',()=>{
  for(const hour of [0,4,8,12,16,20]){
    const temporal=normalizeBirthTemporal({year:1995,month:6,day:15,hour,minute:30,
      location:'Hà Nội',calendarMode:'VN_HISTORICAL',leapMonthPolicy:'keep',lateZiPolicy:'next-day'});
    const targetSheet=castZiweiChart(temporal,'male','nam-phai',2026);
    const targetPalaceScores=computeExpertPalaceScores(targetSheet);
    const past=computePastThreeYears(temporal,'male',1995,2026,'nam-phai');
    expect(past.map(x=>x.year)).toEqual([2023,2024,2025]);
    for(const check of past){
      const sheet=castZiweiChart(temporal,'male','nam-phai',check.year);
      const natal=computeExpertPalaceScores(sheet);
      const baseRows=standalone(sheet);
      const cappedRows=raw(sheet);
      expect(cappedRows).toHaveLength(baseRows.length);
      for(let idx=0;idx<baseRows.length;idx++){
        const base=baseRows[idx]!;
        const capped=cappedRows[idx]!;
        const {catTrungTangSatVi,...cappedRest}=capped;
        if(capped.score===base.score){
          expect(cappedRest).toEqual(base);
        }else{
          // sovana-vanmenh wraps sovana-solver base scores with the non-masking malefic cap
          expect(capped.score).toBeLessThan(base.score);
          expect(capped.branchIndex).toBe(base.branchIndex);
          expect(capped.palaceName).toBe(base.palaceName);
          expect(capped.annualDelta).toBe(base.annualDelta);
          expect(capped.annualScore).toBe(Math.max(15,Math.min(99,capped.score+(capped.annualDelta??0))));
          expect(capped.tierVi).toBe(scoreTierFromNumber(capped.score));
          if(catTrungTangSatVi) expect(capped.summaryVi).toContain('Cát trung tàng Sát');
        }
      }
      for(const row of natal) expectGen13CalibratedContract(row);
      const row=natal.find(x=>x.palaceName===check.luuNienPalaceName)!;
      const targetRow=targetPalaceScores.find(x=>x.palaceName===check.luuNienPalaceName)!;
      expect([check.natalScore,check.annualDelta,check.annualScore]).toEqual([row.score,row.annualDelta,row.annualScore]);
      expect(check.natalScore).toBe(targetRow.score);
    }
  }
});

it('keeps every scored auxiliary pair visible in each palace and all four obstruction states',()=>{
  const names=[...CAT_AUX_STARS,...SAT_AUX_STARS];
  expect(new Set(names).size).toBe(53);
  let checked=0;
  for(const p of fixture().palaces){
    for(const [i,a] of names.entries()) for(const b of names.slice(i+1)){
      for(let mask=0;mask<4;mask++){
        const reading=palaceContext({...p,majorStars:[],minorStars:[{name:a},{name:b}],
          tuanTrung:!!(mask&1),trietLo:!!(mask&2)});
        if(!reading.explanation.includes(a) || !reading.explanation.includes(b))
          throw new Error([p.palaceName,a,b,mask].join('/'));
        checked++;
      }
    }
  }
  expect(checked).toBe(66144);
});

it('retains all combinations of six malefics and four transformations under each obstruction',()=>{
  const stars=['Kình Dương','Đà La','Hỏa Tinh','Linh Tinh','Địa Không','Địa Kiếp',
    'Hóa Khoa','Hóa Quyền','Hóa Lộc','Hóa Kỵ'];
  for(const p of fixture().palaces){
    for(let mask=0;mask<4096;mask++){
      const names=stars.filter((_,i)=>mask&(1<<i));
      const reading=palaceContext({...p,majorStars:[],minorStars:names.map(name=>({name})),
        tuanTrung:!!(mask&1024),trietLo:!!(mask&2048)});
      if(names.some(name=>!reading.explanation.includes(name)) ||
        (mask&63 && !reading.limited)) throw new Error(p.palaceName+' '+mask);
    }
  }
});
