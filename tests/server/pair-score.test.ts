import { beforeAll, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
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

it('keeps non-Nam Phai scores unchanged',()=>{
  const sheet=fixture();
  for(const silo of ['toan-thu','bac-phai-phi-tinh'] as const) {
    const other={...sheet,silo};
    expect(computeExpertPalaceScores(other)).toEqual(raw(other));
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
  const original=raw(sheet)[p.branchIndex]!;
  expect(original.score).toBeGreaterThanOrEqual(70);
  const out=computeExpertPalaceScores(sheet)[p.branchIndex]!;
  expect(out.score).toBe(69);
  expect(out.tierVi).toBe(scoreTierFromNumber(out.score));
  expect(out.annualDelta).toBe(original.annualDelta);
  expect(out.annualScore).toBe(69+original.annualDelta!);
  expect(out.satStars).toContain('Kình Dương');
  expect(out.summaryVi).not.toMatch(/đầu chậm|nền tảng sáng/);
});

it('removes a local penalty without manufacturing a bonus or mutating the chart',()=>{
  const sheet=structuredClone(fixture());
  const p=sheet.palaces[1]!;
  p.palaceName='Tài Bạch';
  p.voChinhDieu=false;
  p.minorStars=[];
  const major=sheet.palaces.flatMap(x=>x.majorStars)[0]!;
  p.majorStars=['Thái Âm','Thái Dương'].map(name=>({...major,name,brightness:'Đắc',sihuaTransform:null}));
  p.trietLo=p.tuanTrung=false;
  const baseline=raw(sheet)[1]!;
  p.majorStars[0]!.sihuaTransform='Hóa Kỵ';
  p.tuanTrung=true;
  const snapshot=structuredClone(sheet);
  const original=raw(sheet);
  const out=computeExpertPalaceScores(sheet);
  expect(sheet).toEqual(snapshot);
  expect(out[1]!.score).toBe(baseline.score);
  expect(out[1]!.score).toBeGreaterThan(original[1]!.score);
  expect(out[1]!.tuanTrietFlags).toContain('Tuần');
  expect(out[1]!.summaryVi).toContain('Hóa Kỵ');
  expect(out[1]!.annualDelta).toBe(original[1]!.annualDelta);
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
