import {afterEach,describe,expect,it,vi} from 'vitest';
import handler from '../../api/agent';
import {REMOTE_MCP_TOOLS} from '../../api/_lib/mcpRemote';
import {resetRateLimitStore} from '../../api/_lib/rateLimit';
afterEach(()=>{vi.unstubAllGlobals();resetRateLimitStore()});
describe('MCP hour contract without a network',()=>{
 it('keeps published input metadata and never fabricates missing time in direct handler invocation',async()=>{
  vi.stubGlobal('fetch',vi.fn(()=>{throw new Error('outbound network blocked')}));
  const tool=REMOTE_MCP_TOOLS.find(x=>x.name==='cast_ziwei_bazi_chart')!;
  expect(tool.inputSchema.properties).toHaveProperty('time');
  expect((tool.inputSchema.required as string[] | undefined) ?? []).not.toContain('time');
  const req=new Request('https://example.invalid/api/mcp',{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'cast_ziwei_bazi_chart',arguments:{date:'1995-01-15'}}})});
  const response=await handler.fetch(req);const json=await response.json() as any;
  if(json.result.isError){expect(json.result.content[0].text).toMatch(/time|giờ/i);return;}
  const p=json.result.structuredContent;expect(p.subject.solarDate).toBe('1995-01-15');expect(p.subject.shichen).toBeNull();expect(p.ziwei.palaces).toHaveLength(0);
 });
});
