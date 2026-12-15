import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks=vi.hoisted(()=>({bundle:vi.fn(()=>({ok:false,message:'test stop'})),ask:vi.fn(()=>({ok:false,message:'test stop'})),hop:vi.fn()}));
vi.mock('../../api/_lib/bundle.js',()=>({computeServerChartBundle:mocks.bundle}));
vi.mock('../../api/_lib/expertQa.js',()=>({computeServerExpertAsk:mocks.ask}));
vi.mock('../../api/_lib/hopban.js',()=>({computeServerHopBan:mocks.hop}));
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
beforeEach(()=>vi.clearAllMocks());
describe('agent hour provenance contract',()=>{
 it.each([{date:'1995-01-15',time:'08:00'},{year:1995,month:1,day:15,hour:8},{createdAt:'1995-01-15T01:00:00Z'}])('treats provided clock as entered, not hospital verified', input=>{
  executeAgentOracleAction({action:'chart',...input});const call=mocks.bundle.mock.calls[0]![0] as any;
  expect(call.birthInput.hospitalVerifiedHour).toBe(false);expect(call.birthInput.hourCertaintyMode).toBe('EXACT_TIME');expect(call.rectStatus).toBeNull();
 });
 it.each([{date:'1995-01-15'},{year:1995,month:1,day:15}])('does not make an assumed noon chart for missing time',input=>{
  executeAgentOracleAction({action:'chart',...input});const call=mocks.bundle.mock.calls[0]![0] as any;
  expect(call.birthInput.hourCertaintyMode).toBe('UNKNOWN');expect(call.birthInput.hospitalVerifiedHour).toBe(false);expect(call.rectStatus).toBe('INVARIANT_INTERSECTION');
 });
 it('does not fabricate a full synastry when either hour is missing',()=>{
  const result=executeAgentOracleAction({action:'synastry',agentA:{date:'1995-01-15'},agentB:{date:'1995-01-16',time:'08:00'}});
  expect(result.ok).toBe(false);expect(mocks.hop).not.toHaveBeenCalled();
 });
 it.each(['1995-01-15','1995-01-15T08:30:00'])('rejects ambiguous timestamp %s instead of inventing a clock or timezone',createdAt=>{
  const result=executeAgentOracleAction({action:'chart',createdAt});
  expect(result.ok).toBe(false);expect(mocks.bundle).not.toHaveBeenCalled();
 });
});
