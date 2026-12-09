import { describe, expect, it } from 'vitest';
import mcpHandler from '../../api/agent';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcpRemote';

function makeRpcRequest(payload: Record<string, unknown>): Request {
  return new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify(payload),
  });
}

describe('Remote Streamable HTTP MCP Endpoint (/api/mcp)', () => {
  it('returns discovery metadata on GET and CORS headers on OPTIONS', async () => {
    const optRes = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'OPTIONS' }),
    );
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get('Access-Control-Allow-Origin')).toBe('*');

    const getRes = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'GET' }),
    );
    expect(getRes.status).toBe(200);
    const data = (await getRes.json()) as { ok: boolean; transport: string; authentication: string };
    expect(data.ok).toBe(true);
    expect(data.transport).toBe('streamable-http');
    expect(data.authentication).toBe('none');
  });

  it('handles initialize, notifications/initialized, and tools/list cleanly', async () => {
    const initRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    );
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as {
      result: { protocolVersion: string; serverInfo: { name: string } };
    };
    expect(initJson.result.protocolVersion).toBe('2025-03-26');
    expect(initJson.result.serverInfo.name).toBe('sovana-vanmenh-mcp');

    const notifRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    );
    expect(notifRes.status).toBe(202);

    const listRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
    );
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    expect(listJson.result.tools.map((t) => t.name)).toEqual(REMOTE_MCP_TOOLS.map((t) => t.name));
  });

  it('executes cast_ziwei_bazi_chart via tools/call and returns grounded markdown + structuredContent', async () => {
    const callRes = await mcpHandler.fetch(
      makeRpcRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'cast_ziwei_bazi_chart',
          arguments: {
            name: 'Nguyen Thanh The',
            date: '2006-08-31',
            time: '01:45',
            gender: 'male',
            location: 'Hà Nội',
            targetYear: 2026,
          },
        },
      }),
    );
    expect(callRes.status).toBe(200);
    const callJson = (await callRes.json()) as {
      result: { isError?: boolean; content: Array<{ text: string }>; structuredContent?: Record<string, unknown> };
    };
    expect(callJson.result.isError).toBeUndefined();
    expect(callJson.result.content[0]?.text).toContain('Nguyen Thanh The');
    expect(callJson.result.structuredContent).toBeTruthy();
  });
});
