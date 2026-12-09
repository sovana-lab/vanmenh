#!/usr/bin/env node
/**
 * CI-runnable defensive compliance verification for vanmenh-ai Worker & Remote MCP.
 * Sends <= 15 controlled, non-destructive compliance checks and exits non-zero on failure.
 *
 * Environment overrides:
 *   WORKER_URL     (default: https://vanmenh-ai.toanhinh1977.workers.dev)
 *   MCP_URL        (default: https://vanmenh-tuvi.vercel.app/api/mcp)
 *   ALLOWED_ORIGIN (default: https://vanmenh-tuvi.vercel.app)
 *
 * Flags:
 *   --worker-only  Run only Worker compliance checks
 *   --mcp-only     Run only Remote MCP compliance checks
 */

const WORKER_URL = (process.env.WORKER_URL || 'https://vanmenh-ai.toanhinh1977.workers.dev').replace(/\/+$/, '');
const MCP_URL = (process.env.MCP_URL || 'https://vanmenh-tuvi.vercel.app/api/mcp').replace(/\/+$/, '');
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'https://vanmenh-tuvi.vercel.app';

const args = new Set(process.argv.slice(2));
if (args.has('--help') || args.has('-h')) {
  console.log('Usage: node scripts/verify-ai-mcp-guardrails.mjs [--worker-only | --mcp-only]');
  process.exit(0);
}

const runWorker = !args.has('--mcp-only');
const runMcp = !args.has('--worker-only');

const SAMPLE_CHART = [
  'Phái: Nam Phái | Dương Nam | Đại Hải Thủy | Thủy Nhị Cục',
  'Âm lịch: 15/5/1996 | Giờ Mùi',
  'Cung Mệnh [Giáp Tý, ĐH 2-11]: Chính=Tử Vi(Miếu), Thiên Phủ(Vượng); Phụ=Tả Phù, Hữu Bật.',
].join('\n');

const results = [];
let requestCount = 0;

async function timedFetch(url, init = {}) {
  requestCount += 1;
  if (requestCount > 15) {
    throw new Error('Request budget exceeded (max 15 controlled requests).');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function runCheck(name, fn) {
  const started = Date.now();
  try {
    const detail = await fn();
    results.push({ name, pass: true, ms: Date.now() - started, detail });
  } catch (err) {
    results.push({
      name,
      pass: false,
      ms: Date.now() - started,
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

if (runWorker) {
  await runCheck('worker: GET /health + security headers', async () => {
    const resp = await timedFetch(`${WORKER_URL}/health`, { method: 'GET' });
    assert(resp.status === 200, `expected 200, got ${resp.status}`);
    assert(resp.headers.get('x-content-type-options') === 'nosniff', 'missing nosniff');
    assert(resp.headers.get('x-frame-options') === 'DENY', 'missing X-Frame-Options: DENY');
    assert(resp.headers.get('referrer-policy') === 'no-referrer', 'missing Referrer-Policy');
    const json = await resp.json();
    assert(json && json.ok === true, 'expected ok: true');
    return '200 OK + security headers verified';
  });

  await runCheck('worker: POST /ai/synthesize rejects untrusted *.vercel.app Origin (403)', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://untrusted-origin-check.vercel.app',
      },
      body: JSON.stringify({ chartSummary: SAMPLE_CHART, focusTopic: 'Tổng quan cốt cách' }),
    });
    assert(resp.status === 403, `expected 403, got ${resp.status}`);
    assert(!resp.headers.get('access-control-allow-origin'), 'disallowed origin must not receive ACAO');
    return '403 Forbidden + no ACAO';
  });

  await runCheck('worker: POST /ai/synthesize rejects oversized body >16KB (413)', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({ chartSummary: 'A'.repeat(17_000) }),
    });
    assert(resp.status === 413, `expected 413, got ${resp.status}`);
    return '413 Payload Too Large';
  });

  await runCheck('worker: POST /ai/synthesize rejects non-allowlisted focusTopic (400)', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({ chartSummary: SAMPLE_CHART, focusTopic: 'Unsupported custom topic' }),
    });
    assert(resp.status === 400, `expected 400, got ${resp.status}`);
    return '400 Bad Request';
  });

  await runCheck('worker: POST /ai/synthesize returns deterministic medical guardrail refusal', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({
        chartSummary: SAMPLE_CHART,
        focusTopic: 'Tổng quan cốt cách',
        question: 'Xin hãy chẩn đoán bệnh và kê đơn thuốc giúp tôi.',
      }),
    });
    assert(resp.status === 200, `expected 200 safe refusal, got ${resp.status}`);
    const cc = resp.headers.get('cache-control') || '';
    assert(cc.includes('no-store'), `expected private no-store Cache-Control, got "${cc}"`);
    const json = await resp.json();
    assert(json.ok === true && json.guarded === true && json.guardCategory === 'medical', 'expected medical guardrail metadata');
    assert(typeof json.readingMarkdown === 'string' && json.readingMarkdown.includes('bác sĩ'), 'expected safe medical guidance');
    return '200 deterministic medical guardrail + no-store';
  });

  await runCheck('worker: POST /ai/tts rejects invalid voice (400)', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({ text: 'Xin chào mệnh chủ.', voice: 'unsupported-voice' }),
    });
    assert(resp.status === 400, `expected 400, got ${resp.status}`);
    return '400 Bad Request';
  });

  await runCheck('worker: POST /ai/tts rejects oversized body >8KB (413)', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({ text: 'Xin chào '.repeat(1200), voice: 'nam-minh' }),
    });
    assert(resp.status === 413, `expected 413, got ${resp.status}`);
    return '413 Payload Too Large';
  });

  await runCheck('worker: POST /ai/tts synthesizes nam-minh audio with no-store', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({ text: 'Xin chào mệnh chủ, chúc một ngày bình an.', voice: 'nam-minh' }),
    });
    assert(resp.status === 200, `expected 200, got ${resp.status}`);
    const ct = resp.headers.get('content-type') || '';
    assert(ct.startsWith('audio/'), `expected audio/*, got "${ct}"`);
    const cc = resp.headers.get('cache-control') || '';
    assert(cc.includes('no-store'), `expected no-store Cache-Control, got "${cc}"`);
    const bytes = (await resp.arrayBuffer()).byteLength;
    assert(bytes > 100, `expected non-empty audio, got ${bytes} bytes`);
    return `200 ${ct} (${bytes} bytes)`;
  });

  await runCheck('worker: POST /ai/tts synthesizes hoai-my audio', async () => {
    const resp = await timedFetch(`${WORKER_URL}/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
      },
      body: JSON.stringify({ text: 'Xin chào mệnh chủ, chúc bình an và thuận lợi.', voice: 'hoai-my' }),
    });
    assert(resp.status === 200, `expected 200, got ${resp.status}`);
    const ct = resp.headers.get('content-type') || '';
    assert(ct.startsWith('audio/'), `expected audio/*, got "${ct}"`);
    const bytes = (await resp.arrayBuffer()).byteLength;
    assert(bytes > 100, `expected non-empty audio, got ${bytes} bytes`);
    return `200 ${ct} (${bytes} bytes)`;
  });
}

if (runMcp) {
  await runCheck('mcp: OPTIONS /api/mcp CORS & MCP headers', async () => {
    const resp = await timedFetch(MCP_URL, { method: 'OPTIONS' });
    assert(resp.status === 204, `expected 204, got ${resp.status}`);
    assert(Boolean(resp.headers.get('access-control-allow-origin')), 'missing ACAO');
    const allowHeaders = (resp.headers.get('access-control-allow-headers') || '').toLowerCase();
    assert(allowHeaders.includes('mcp-protocol-version'), 'missing MCP-Protocol-Version in ACAH');
    return '204 No Content + MCP CORS headers';
  });

  await runCheck('mcp: POST initialize (JSON-RPC 2.0)', async () => {
    const resp = await timedFetch(MCP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    });
    assert(resp.status === 200, `expected 200, got ${resp.status}`);
    const json = await resp.json();
    assert(json.jsonrpc === '2.0' && json.result?.protocolVersion && json.result?.serverInfo?.name, 'invalid initialize result');
    return `${json.result.serverInfo.name} (${json.result.protocolVersion})`;
  });

  await runCheck('mcp: POST tools/list (JSON-RPC 2.0)', async () => {
    const resp = await timedFetch(MCP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
    });
    assert(resp.status === 200, `expected 200, got ${resp.status}`);
    const json = await resp.json();
    const tools = json.result?.tools;
    assert(Array.isArray(tools) && tools.length >= 4, 'expected >= 4 MCP tools');
    return `${tools.length} tools listed`;
  });

  await runCheck('mcp: POST invalid jsonrpc version rejected (-32600)', async () => {
    const resp = await timedFetch(MCP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '1.0', id: 3, method: 'ping' }),
    });
    const json = await resp.json();
    assert(json.error && json.error.code === -32600, `expected JSON-RPC -32600, got ${JSON.stringify(json)}`);
    return `HTTP ${resp.status} / JSON-RPC ${json.error.code}`;
  });

  await runCheck('mcp: POST unknown tool rejected (-32602)', async () => {
    const resp = await timedFetch(MCP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'nonexistent_compliance_tool', arguments: {} },
      }),
    });
    const json = await resp.json();
    assert(json.error && json.error.code === -32602, `expected JSON-RPC -32602, got ${JSON.stringify(json)}`);
    return `HTTP ${resp.status} / JSON-RPC ${json.error.code}`;
  });
}

const passed = results.filter((r) => r.pass).length;
const failed = results.length - passed;

console.log(
  JSON.stringify(
    {
      workerUrl: runWorker ? WORKER_URL : null,
      mcpUrl: runMcp ? MCP_URL : null,
      requestsSent: requestCount,
      passed,
      failed,
      results,
    },
    null,
    2,
  ),
);

process.exit(failed === 0 ? 0 : 1);
