import { createHmac, randomUUID } from 'node:crypto';
import { getEnhanceTokenSecret } from './enhanceToken.js';
import { findForbiddenPiiKeys } from './readingEvidenceBuilder.js';

export function createRequestId(): string {
  return randomUUID();
}

export function attachRequestIdHeader(response: Response, requestId: string): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Request-Id', requestId);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export interface ReadingTelemetryEvent {
  readonly requestId: string;
  readonly route: string;
  readonly topic?: string | undefined;
  readonly packetHash?: string | undefined;
  readonly tierAttempted: 'deterministic' | 'cache' | 'gemini_v2';
  readonly tierSucceeded: 'deterministic' | 'cache' | 'gemini_v2' | 'error';
  readonly cacheStatus: 'hit' | 'miss' | 'bypass';
  readonly verifierOk: boolean | null;
  readonly violationCodes: readonly string[];
  readonly wasmColdStart: boolean;
  readonly durationMs: number;
  readonly payloadBytes?: number | undefined;
  readonly rateLimitBackend: 'upstash' | 'memory';
}

export function emitReadingTelemetry(
  event: ReadingTelemetryEvent,
  sink?: (line: string) => void,
): string {
  const sanitizedEvent: Record<string, unknown> = {
    ts: new Date().toISOString(),
    requestId: String(event.requestId),
    route: String(event.route),
    tierAttempted: event.tierAttempted,
    tierSucceeded: event.tierSucceeded,
    cacheStatus: event.cacheStatus,
    verifierOk: event.verifierOk,
    violationCodes: event.violationCodes.filter((c): c is string => typeof c === 'string'),
    wasmColdStart: Boolean(event.wasmColdStart),
    durationMs: Math.max(0, Math.round(Number.isFinite(event.durationMs) ? event.durationMs : 0)),
    rateLimitBackend: event.rateLimitBackend,
  };

  if (typeof event.topic === 'string' && event.topic.length > 0) {
    sanitizedEvent.topic = event.topic;
  }
  if (typeof event.packetHash === 'string' && event.packetHash.length > 0) {
    const secret = getEnhanceTokenSecret();
    if (secret) {
      sanitizedEvent.packetHash = createHmac('sha256', secret)
        .update(event.packetHash, 'utf8')
        .digest('hex')
        .slice(0, 16);
    }
  }
  if (typeof event.payloadBytes === 'number' && Number.isFinite(event.payloadBytes)) {
    sanitizedEvent.payloadBytes = Math.max(0, Math.round(event.payloadBytes));
  }

  const piiHits = findForbiddenPiiKeys(sanitizedEvent);
  if (piiHits.length > 0) {
    throw new Error(`Forbidden PII keys detected in telemetry event: ${piiHits.join(', ')}`);
  }

  const line = JSON.stringify(sanitizedEvent);
  const emit = sink ?? ((l: string) => console.info(l));
  emit(line);
  return line;
}
