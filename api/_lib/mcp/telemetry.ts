/**
 * Zero-PII structured JSON telemetry logger for Remote MCP v2 JSON-RPC calls.
 * NEVER logs birth dates, birth times, names, locations, coordinates, questions, or raw arguments.
 */

export interface McpTelemetryEvent {
  readonly requestId: string;
  readonly protocolVersion: string;
  readonly method: string;
  readonly tier: 'anonymous' | 'api-key';
  readonly status: 'ok' | 'error';
  readonly httpStatus: number;
  readonly durationMs: number;
  readonly toolName?: string;
  readonly resourceKind?: 'excerpts' | 'rules';
  readonly promptName?: string;
  readonly rpcErrorCode?: number;
}

export interface SanitizedMcpTelemetryRecord {
  readonly event: 'mcp_rpc';
  readonly ts: string;
  readonly requestId: string;
  readonly protocolVersion: string;
  readonly method: string;
  readonly tier: 'anonymous' | 'api-key';
  readonly status: 'ok' | 'error';
  readonly httpStatus: number;
  readonly durationMs: number;
  readonly toolName?: string;
  readonly resourceKind?: 'excerpts' | 'rules';
  readonly promptName?: string;
  readonly rpcErrorCode?: number;
}

function cleanToken(raw: string | undefined, maxLen = 64): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[^A-Za-z0-9._:/-]/g, '').slice(0, maxLen);
  return cleaned || undefined;
}

export function buildZeroPiiTelemetryRecord(
  input: McpTelemetryEvent,
  nowIso: string = new Date().toISOString(),
): SanitizedMcpTelemetryRecord {
  const toolName = cleanToken(input.toolName, 64);
  const promptName = cleanToken(input.promptName, 64);
  return {
    event: 'mcp_rpc',
    ts: nowIso,
    requestId: cleanToken(input.requestId, 64) ?? 'unknown',
    protocolVersion: cleanToken(input.protocolVersion, 16) ?? '2025-06-18',
    method: cleanToken(input.method, 64) ?? 'unknown',
    tier: input.tier === 'api-key' ? 'api-key' : 'anonymous',
    status: input.status === 'error' ? 'error' : 'ok',
    httpStatus: Math.trunc(input.httpStatus),
    durationMs: Math.max(0, Math.round(input.durationMs)),
    ...(toolName ? { toolName } : {}),
    ...(input.resourceKind ? { resourceKind: input.resourceKind } : {}),
    ...(promptName ? { promptName } : {}),
    ...(typeof input.rpcErrorCode === 'number' ? { rpcErrorCode: Math.trunc(input.rpcErrorCode) } : {}),
  };
}

export function emitMcpTelemetry(input: McpTelemetryEvent): SanitizedMcpTelemetryRecord {
  const record = buildZeroPiiTelemetryRecord(input);
  console.info(JSON.stringify(record));
  return record;
}
