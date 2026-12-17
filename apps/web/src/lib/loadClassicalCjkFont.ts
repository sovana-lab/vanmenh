let cjkFontPromise: Promise<void> | null = null;

/**
 * Lazily injects the Chiron Sung HK Variable `@font-face` stylesheet (`chiron-cjk.css`)
 * on demand so the ~884 KiB CJK/Classical Hanzi variable font stays off the critical
 * initial render path (`fonts.css`).
 */
export function ensureClassicalCjkFont(): Promise<void> {
  if (!cjkFontPromise) {
    cjkFontPromise = import('../styles/chiron-cjk.css')
      .then(() => undefined)
      .catch(() => {
        cjkFontPromise = null;
      });
  }
  return cjkFontPromise;
}
