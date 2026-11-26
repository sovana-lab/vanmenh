export function fallbackExecCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }
  return ok;
}

export interface CopyTextCallbacks {
  onOptimisticStart?: () => void;
  onSuccess?: () => void;
  onFailure?: () => void;
}

/**
 * Copies text with Clipboard API + execCommand fallback for Zalo/Messenger in-app WebViews.
 * Preserves synchronous optimistic feedback when navigator.clipboard.writeText is present.
 */
export function copyTextWithFallback(
  text: string,
  callbacks: CopyTextCallbacks = {},
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    callbacks.onOptimisticStart?.();
    return navigator.clipboard
      .writeText(text)
      .then(() => {
        callbacks.onSuccess?.();
        return true;
      })
      .catch(() => {
        const ok = fallbackExecCopy(text);
        if (ok) {
          callbacks.onSuccess?.();
        } else {
          callbacks.onFailure?.();
        }
        return ok;
      });
  }
  const ok = fallbackExecCopy(text);
  if (ok) {
    callbacks.onSuccess?.();
  } else {
    callbacks.onFailure?.();
  }
  return Promise.resolve(ok);
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return fallbackExecCopy(text);
    }
  }
  return fallbackExecCopy(text);
}
