/**
 * Zero-PII structured JSON telemetry logger for Remote MCP v2 JSON-RPC calls.
 * CWE-532 hardened: logs ONLY server-generated requestIds and strictly allowlisted
 * canonical method/tool/prompt names (unknown client strings collapse to 'unknown').
 * NEVER logs client-supplied headers, birth dates, names, locations, or raw arguments.
 */
import { findForbiddenPiiKeys } from '../readingEvidenceBuilder.js';
import { MCP_PROMPTS, REMOTE_MCP_TOOL_NAMES } from './registry.js';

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
  readonly protocolVersion: '2025-06-18' | '2025-03-26';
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

const ALLOWED_METHODS = new Set<string>([
  'initialize',
  'ping',
  'notification',
  'tools/list',
  'tools/call',
  'resources/list',
  'resources/templates/list',
  'resources/read',
  'prompts/list',
  'prompts/get',
  'parse_error',
  'batch_rejected',
  'invalid_request',
  'invalid_jsonrpc',
  'missing_method',
  'method_not_found',
  'unsupported_protocol_version',
]);

const ALLOWED_TOOLS = new Set<string>(REMOTE_MCP_TOOL_NAMES);
const ALLOWED_PROMPTS = new Set<string>(MCP_PROMPTS.map((p) => p.name));
const SERVER_REQUEST_ID_RE = /^mcp_[a-f0-9]{16}$/;

export function buildZeroPiiTelemetryRecord(
  input: McpTelemetryEvent,
  nowIso: string = new Date().toISOString(),
): SanitizedMcpTelemetryRecord {
  const safeRequestId = SERVER_REQUEST_ID_RE.test(input.requestId) ? input.requestId : 'mcp_server';
  const safeMethod = ALLOWED_METHODS.has(input.method) ? input.method : 'unknown';
  const safeProtocol = input.protocolVersion === '2025-03-26' ? '2025-03-26' : '2025-06-18';
  const safeTool =
    input.toolName !== undefined
      ? ALLOWED_TOOLS.has(input.toolName)
        ? input.toolName
        : 'unknown'
      : undefined;
  const safePrompt =
    input.promptName !== undefined
      ? ALLOWED_PROMPTS.has(input.promptName)
        ? input.promptName
        : 'unknown'
      : undefined;

  return {
    event: 'mcp_rpc',
    ts: nowIso,
    requestId: safeRequestId,
    protocolVersion: safeProtocol,
    method: safeMethod,
    tier: input.tier === 'api-key' ? 'api-key' : 'anonymous',
    status: input.status === 'error' ? 'error' : 'ok',
    httpStatus: Math.trunc(input.httpStatus),
    durationMs: Math.max(0, Math.round(input.durationMs)),
    ...(safeTool ? { toolName: safeTool } : {}),
    ...(input.resourceKind === 'excerpts' || input.resourceKind === 'rules'
      ? { resourceKind: input.resourceKind }
      : {}),
    ...(safePrompt ? { promptName: safePrompt } : {}),
    ...(typeof input.rpcErrorCode === 'number' ? { rpcErrorCode: Math.trunc(input.rpcErrorCode) } : {}),
  };
}

export function emitMcpTelemetry(
  input: McpTelemetryEvent,
  sink?: (line: string) => void,
): SanitizedMcpTelemetryRecord {
  const record = buildZeroPiiTelemetryRecord(input);
  const piiHits = findForbiddenPiiKeys(record);
  if (piiHits.length > 0) {
    throw new Error(`Forbidden PII keys detected in MCP telemetry record: ${piiHits.join(', ')}`);
  }
  const line = JSON.stringify(record);
  const emit = sink ?? ((l: string) => console.info(l));
  emit(line);
  return record;
}
