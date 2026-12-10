/**
 * Zero-PII Vercel Web Analytics & Anonymous Error Beacon.
 *
 * Strictly strips ALL query parameters, hashes, and potential PII (birth date,
 * birth time, full name, coordinates, free-text questions, stack traces) before
 * any pageview or anonymous error code leaves the browser.
 */

import { recordSanctuaryEvent } from './stageAnchor';

export type AllowedAnalyticsRoute = '/' | '/vi/east' | '/en/west' | '/agents';

export interface AnalyticsBeforeSendEvent {
  type: 'pageview' | 'event';
  url: string;
}

export type AnonymousErrorCode =
  | 'CHUNK_PRELOAD_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'STORAGE_ERROR'
  | 'SYNTAX_ERROR'
  | 'TYPE_ERROR'
  | 'RANGE_ERROR'
  | 'RUNTIME_ERROR';

const MAX_ERRORS_PER_SESSION = 10;
const ERROR_CODE_PATTERN = /^[A-Z0-9_]{2,32}$/;
const VERCEL_INSIGHTS_SCRIPT_SRC = '/_vercel/insights/script.js';

type VaFunction = ((event: string, properties?: unknown) => void) & {
  q?: unknown[][];
};

interface VaWindow extends Window {
  va?: VaFunction;
  vaq?: unknown[][];
}

let sessionErrorCount = 0;
let initializedCleanup: (() => void) | null = null;

/**
 * Normalize any raw pathname into one of the four allowed route buckets.
 * Strips query strings, fragments, and arbitrary sub-segments.
 */
export function sanitizeAnalyticsPath(rawPath: string): AllowedAnalyticsRoute {
  const withoutQueryOrHash = rawPath.split(/[?#]/, 1)[0] ?? '';
  const normalized = withoutQueryOrHash.trim().replace(/\/+$/, '').toLowerCase();

  if (normalized === '/agents' || normalized.startsWith('/agents/')) {
    return '/agents';
  }
  if (normalized === '/en/west' || normalized.startsWith('/en/west/')) {
    return '/en/west';
  }
  if (
    normalized === '/vi/east' ||
    normalized.startsWith('/vi/east/') ||
    normalized === '/app' ||
    normalized.startsWith('/app/')
  ) {
    return '/vi/east';
  }
  return '/';
}

/**
 * Strictly strip all query strings, hashes, credentials, and non-allowlisted
 * path segments from a URL before sending to analytics.
 */
export function sanitizeAnalyticsUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '/';

  const isAbsolute = /^https?:\/\//i.test(trimmed);
  try {
    const parsed = new URL(trimmed, 'https://vanmenh.app');
    const safePath = sanitizeAnalyticsPath(parsed.pathname);
    return isAbsolute ? `${parsed.origin}${safePath}` : safePath;
  } catch {
    return sanitizeAnalyticsPath(trimmed);
  }
}

/**
 * Vercel Web Analytics `beforeSend` hook enforcing Zero-PII URLs.
 */
export function beforeSendAnalyticsEvent<T extends AnalyticsBeforeSendEvent>(event: T): T {
  return {
    ...event,
    url: sanitizeAnalyticsUrl(event.url),
  };
}

/**
 * Classify a runtime exception into a strict allowlist of anonymous error codes.
 * Never returns raw error messages, stack traces, URLs, or user input.
 */
export function classifyAnonymousErrorCode(err: unknown): AnonymousErrorCode {
  if (!err || typeof err !== 'object') {
    return 'RUNTIME_ERROR';
  }

  const name =
    'name' in err && typeof (err as { name?: unknown }).name === 'string'
      ? (err as { name: string }).name
      : '';
  const message =
    'message' in err && typeof (err as { message?: unknown }).message === 'string'
      ? (err as { message: string }).message
      : '';

  if (/ChunkLoadError/i.test(name) || /Failed to fetch dynamically imported module|Importing a module script failed/i.test(message)) {
    return 'CHUNK_PRELOAD_ERROR';
  }
  if (name === 'AbortError' || name === 'TimeoutError') {
    return 'TIMEOUT_ERROR';
  }
  if (name === 'QuotaExceededError' || name === 'SecurityError') {
    return 'STORAGE_ERROR';
  }
  if (/NetworkError|Failed to fetch|Load failed/i.test(message)) {
    return 'NETWORK_ERROR';
  }
  if (name === 'SyntaxError') return 'SYNTAX_ERROR';
  if (name === 'TypeError') return 'TYPE_ERROR';
  if (name === 'RangeError') return 'RANGE_ERROR';
  return 'RUNTIME_ERROR';
}

function ensureVaQueue(win: VaWindow): VaFunction {
  if (!win.va) {
    win.va = function (...params: unknown[]) {
      (win.vaq = win.vaq || []).push(params);
    };
  }
  return win.va;
}

/**
 * Emit an anonymous, non-PII error beacon containing only an allowlisted error
 * code and normalized route bucket.
 */
export function trackAnonymousError(code: string, routePath?: string): boolean {
  if (sessionErrorCount >= MAX_ERRORS_PER_SESSION) {
    return false;
  }
  sessionErrorCount += 1;

  const safeCode: string = ERROR_CODE_PATTERN.test(code) ? code : 'RUNTIME_ERROR';
  const rawRoute =
    routePath ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const safeRoute = sanitizeAnalyticsPath(rawRoute);

  recordSanctuaryEvent('analytics:error', `${safeCode}@${safeRoute}`);

  if (typeof window !== 'undefined') {
    const win = window as VaWindow;
    if (typeof win.va === 'function') {
      win.va('event', {
        name: 'app_error',
        data: { code: safeCode, route: safeRoute },
      });
    }
  }
  return true;
}

export function resetAnalyticsSessionForTests(): void {
  sessionErrorCount = 0;
  if (initializedCleanup) {
    initializedCleanup();
    initializedCleanup = null;
  }
}

/**
 * Initialize Zero-PII Vercel Web Analytics and global anonymous error listeners.
 * Safe in SSR/jsdom and idempotent across repeated calls.
 */
export function initZeroPiiAnalytics(options?: { forceEnable?: boolean }): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  if (initializedCleanup) {
    return initializedCleanup;
  }

  const enabled = options?.forceEnable ?? Boolean(import.meta.env?.PROD);
  const win = window as VaWindow;

  if (enabled) {
    const va = ensureVaQueue(win);
    va('beforeSend', beforeSendAnalyticsEvent);

    const existing = document.querySelector(`script[src="${VERCEL_INSIGHTS_SCRIPT_SRC}"]`);
    if (!existing) {
      const script = document.createElement('script');
      script.defer = true;
      script.src = VERCEL_INSIGHTS_SCRIPT_SRC;
      script.dataset.sdkn = 'vanmenh-zero-pii';
      document.head.appendChild(script);
    }
  }

  const onError = (event: ErrorEvent) => {
    trackAnonymousError(classifyAnonymousErrorCode(event.error));
  };

  const onRejection = (event: PromiseRejectionEvent) => {
    trackAnonymousError(classifyAnonymousErrorCode(event.reason));
  };

  const onPreloadError = () => {
    trackAnonymousError('CHUNK_PRELOAD_ERROR');
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  window.addEventListener('vite:preloadError', onPreloadError);

  const cleanup = () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
    window.removeEventListener('vite:preloadError', onPreloadError);
    if (initializedCleanup === cleanup) {
      initializedCleanup = null;
    }
  };
  initializedCleanup = cleanup;
  return cleanup;
}
