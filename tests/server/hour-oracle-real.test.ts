import { beforeAll, describe, expect, it } from 'vitest';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
beforeAll(async()=>{await ensureServerDataReady()});
describe('agent unknown-hour actual offline engine',()=>{
 it('returns no fabricated birth clock or populated hour-dependent chart',()=>{
  const r=executeAgentOracleAction({action:'chart',date:'1995-01-15',location:'Hà Nội'});
  expect(r.ok).toBe(true);if(!r.ok)return;
  const p=r.payload as any; expect(p.subject.solarDate).toBe('1995-01-15');expect(p.subject.hourSource).toBe('unknown');expect(p.subject.shichen).toBeNull();expect(p.ziwei.palaces).toHaveLength(0);
   expect(p.bazi.basis).toBe('NOON_PLACEHOLDER');expect(p.bazi.caveatVi).toMatch(/12:00/);
  expect(p.bazi.pillars.find((x:any)=>x.role==='Giờ')?.stemBranch).toMatch(/Chưa rõ|Chưa khóa giờ/);
 });
 it('reports a supplied time only as provided',()=>{
  const r=executeAgentOracleAction({action:'chart',date:'1995-01-15',time:'08:00'});
  expect(r.ok).toBe(true);if(!r.ok)return;
  expect((r.payload as any).subject.hourSource).toBe('provided');
  expect((r.payload as any).bazi.basis).toBe('PROVIDED_TIME');
 });
 it('returns the same invariant pillars for equivalent date-only input shapes',()=>{
  const payloads=[{date:'1995-01-15'},{year:1995,month:1,day:15},{year:1995,month:1,day:15,hour:null}];
  const values=payloads.map(input=>{
   const result=executeAgentOracleAction({action:'chart',...input,targetYear:2026});
   expect(result.ok).toBe(true);if(!result.ok)throw new Error(result.message);
   const p=result.payload as any;
   expect(p.subject.shichen).toBeNull();expect(p.ziwei.palaces).toHaveLength(0);
   return p.bazi.pillars;
  });
  expect(values[1]).toEqual(values[0]);expect(values[2]).toEqual(values[0]);
 });
});
