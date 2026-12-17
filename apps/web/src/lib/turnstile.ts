interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  appearance?: 'always' | 'execute' | 'interaction-only';
  retry?: 'auto' | 'never';
  'retry-interval'?: number;
  callback?: (token: string) => void;
  'error-callback'?: (errorCode?: string | number) => void;
  'expired-callback'?: () => void;
  'before-interactive-callback'?: () => void;
  'after-interactive-callback'?: () => void;
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string;
  execute?: (widgetId: string) => void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SILENT_TIMEOUT_MS = 12_000;
const INTERACTIVE_TIMEOUT_MS = 60_000;

let scriptLoadPromise: Promise<TurnstileApi | null> | null = null;

function getTurnstileSiteKey(): string {
  const raw = import.meta.env?.VITE_TURNSTILE_SITE_KEY;
  return typeof raw === 'string' ? raw.trim() : '';
}

function loadTurnstileScript(): Promise<TurnstileApi | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  let existing = document.querySelector<HTMLScriptElement>(
    `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
  );
  if (existing) {
    const readyState = (existing as HTMLScriptElement & { readyState?: string }).readyState;
    if (
      existing.dataset.loaded === '1' ||
      readyState === 'complete' ||
      readyState === 'loaded'
    ) {
      return Promise.resolve(window.turnstile ?? null);
    }
    if (existing.dataset.error === '1') {
      existing.remove();
      existing = null;
    }
  }

  scriptLoadPromise = new Promise<TurnstileApi | null>((resolve) => {
    if (existing) {
      const target = existing;
      const onLoad = () => {
        target.removeEventListener('error', onError);
        target.dataset.loaded = '1';
        if (!window.turnstile) {
          scriptLoadPromise = null;
        }
        resolve(window.turnstile ?? null);
      };
      const onError = () => {
        target.removeEventListener('load', onLoad);
        target.dataset.error = '1';
        target.remove();
        scriptLoadPromise = null;
        resolve(null);
      };
      target.addEventListener('load', onLoad, { once: true });
      target.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = '1';
      if (!window.turnstile) {
        scriptLoadPromise = null;
      }
      resolve(window.turnstile ?? null);
    };
    script.onerror = () => {
      script.dataset.error = '1';
      script.remove();
      scriptLoadPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

function createAbortError(): Error {
  if (typeof DOMException === 'function') {
    const domErr = new DOMException('The operation was aborted.', 'AbortError');
    if (domErr instanceof Error) return domErr;
  }
  const err = new Error('The operation was aborted.');
  err.name = 'AbortError';
  return err;
}

async function awaitWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) throw createAbortError();
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(createAbortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

/**
 * Acquires a single-use Cloudflare Turnstile token in Managed + interaction-only mode.
 * Stays invisible during normal verification and surfaces a centered verification card
 * only if Cloudflare explicitly requests interactive confirmation (e.g., Brave Shields / VPN).
 * Returns `null` immediately when `VITE_TURNSTILE_SITE_KEY` is unset.
 */
export async function getTurnstileToken(
  action: 'chart_bundle' | 'ai_synthesize' | 'ai_chat',
  signal?: AbortSignal,
): Promise<string | null> {
  if (signal?.aborted) {
    throw createAbortError();
  }

  const siteKey = getTurnstileSiteKey();
  if (!siteKey || typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const api = window.turnstile ?? (await awaitWithAbort(loadTurnstileScript(), signal));
  if (signal?.aborted) {
    throw createAbortError();
  }
  if (!api) {
    return null;
  }

  return new Promise<string | null>((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '10000';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.background = 'rgba(15, 14, 12, 0.35)';
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    overlay.style.transition = 'opacity 150ms ease';

    const card = document.createElement('div');
    card.style.background = '#faf7f0';
    card.style.border = '1px solid rgba(28, 25, 23, 0.14)';
    card.style.borderRadius = '12px';
    card.style.padding = '16px 20px';
    card.style.boxShadow = '0 12px 32px rgba(0, 0, 0, 0.18)';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.alignItems = 'center';
    card.style.gap = '10px';

    const label = document.createElement('p');
    label.textContent = 'Xác minh nhanh để tiếp tục';
    label.style.margin = '0';
    label.style.fontSize = '13px';
    label.style.fontWeight = '600';
    label.style.color = '#1c1917';

    const host = document.createElement('div');
    card.appendChild(label);
    card.appendChild(host);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    let settled = false;
    let widgetId: string | null = null;
    let timer: ReturnType<typeof globalThis.setTimeout> | null = null;

    const cleanup = () => {
      if (timer !== null) {
        globalThis.clearTimeout(timer);
        timer = null;
      }
      signal?.removeEventListener('abort', onAbort);
      if (widgetId !== null) {
        try {
          api.remove(widgetId);
        } catch {
          // ignore cleanup errors
        }
        widgetId = null;
      }
      overlay.remove();
    };

    const finish = (token: string | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(token);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createAbortError());
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    timer = globalThis.setTimeout(() => finish(null), SILENT_TIMEOUT_MS);

    try {
      widgetId = api.render(host, {
        sitekey: siteKey,
        action,
        theme: 'auto',
        appearance: 'interaction-only',
        retry: 'never',
        callback: (token: string) => finish(token || null),
        'before-interactive-callback': () => {
          if (settled) return;
          overlay.style.opacity = '1';
          overlay.style.pointerEvents = 'auto';
          if (timer !== null) {
            globalThis.clearTimeout(timer);
          }
          timer = globalThis.setTimeout(() => finish(null), INTERACTIVE_TIMEOUT_MS);
        },
        'after-interactive-callback': () => {
          if (settled) return;
          overlay.style.opacity = '0';
          overlay.style.pointerEvents = 'none';
        },
        'error-callback': () => finish(null),
        'expired-callback': () => finish(null),
      });
      if (settled && widgetId !== null) {
        try {
          api.remove(widgetId);
        } catch {
          // ignore cleanup errors
        }
        widgetId = null;
      }
    } catch {
      finish(null);
    }
  });
}
