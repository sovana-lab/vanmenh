interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  size?: 'normal' | 'compact' | 'flexible';
  appearance?: 'always' | 'execute' | 'interaction-only';
  callback?: (token: string) => void;
  'error-callback'?: () => void;
  'expired-callback'?: () => void;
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
const TOKEN_TIMEOUT_MS = 8_000;

let scriptLoadPromise: Promise<TurnstileApi | null> | null = null;

function getTurnstileSiteKey(): string {
  const raw = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_TURNSTILE_SITE_KEY;
  return (raw ?? '').trim();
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

  scriptLoadPromise = new Promise<TurnstileApi | null>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(window.turnstile ?? null), { once: true });
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile ?? null);
    script.onerror = () => {
      scriptLoadPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

/**
 * Acquires a single-use Cloudflare Turnstile token in invisible/managed compact mode.
 * Returns `null` immediately (zero DOM / network cost) when `VITE_TURNSTILE_SITE_KEY` is unset.
 */
export async function getTurnstileToken(action: 'chart_bundle' | 'ai_synthesize'): Promise<string | null> {
  const siteKey = getTurnstileSiteKey();
  if (!siteKey || typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const api = await loadTurnstileScript();
  if (!api) {
    return null;
  }

  return new Promise<string | null>((resolve) => {
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.position = 'fixed';
    host.style.bottom = '0';
    host.style.right = '0';
    host.style.width = '0';
    host.style.height = '0';
    host.style.overflow = 'hidden';
    host.style.pointerEvents = 'none';
    document.body.appendChild(host);

    let settled = false;
    let widgetId: string | null = null;
    const cleanup = () => {
      if (widgetId !== null) {
        try {
          api.remove(widgetId);
        } catch {
          // ignore cleanup errors
        }
        widgetId = null;
      }
      host.remove();
    };

    const finish = (token: string | null) => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      cleanup();
      resolve(token);
    };

    const timer = globalThis.setTimeout(() => finish(null), TOKEN_TIMEOUT_MS);

    try {
      widgetId = api.render(host, {
        sitekey: siteKey,
        action,
        size: 'compact',
        appearance: 'interaction-only',
        callback: (token: string) => finish(token || null),
        'error-callback': () => finish(null),
        'expired-callback': () => finish(null),
      });
    } catch {
      finish(null);
    }
  });
}
