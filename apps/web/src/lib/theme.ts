export type SacredTheme = 'son-mai' | 'hoang-giay';

export const THEME_STORAGE_KEY = 'vanmenh.theme.v5';

export const THEME_META_COLOR: Record<SacredTheme, string> = {
  'son-mai': '#120E0B',
  'hoang-giay': '#EFE4CE',
};

export function normalizeSacredTheme(value: unknown): SacredTheme {
  return value === 'hoang-giay' ? 'hoang-giay' : 'son-mai';
}

export function hasStoredThemePreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'son-mai' || raw === 'hoang-giay';
  } catch {
    return false;
  }
}

export function getDefaultThemeForRoute(_pathname: string, _search = '', _hash = ''): SacredTheme {
  return 'son-mai';
}

export function readStoredTheme(pathname?: string, search?: string, hash?: string): SacredTheme {
  if (typeof window === 'undefined') return 'son-mai';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'son-mai' || stored === 'hoang-giay') {
      return stored;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return getDefaultThemeForRoute(
    pathname ?? window.location.pathname,
    search ?? window.location.search,
    hash ?? window.location.hash,
  );
}

let themeChangeRevision = 0;
const themeListeners = new Set<(theme: SacredTheme) => void>();

export function subscribeSacredTheme(listener: (theme: SacredTheme) => void): () => void {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

export function applySacredThemeToDocument(theme: SacredTheme, persist = true): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    const view = document.defaultView;
    if (root.dataset.theme && root.dataset.theme !== theme && view?.requestAnimationFrame) {
      // Simultaneously animating foreground/background tokens can dip below
      // AA even when both palettes pass. Commit the new palette as one frame.
      const revision = ++themeChangeRevision;
      root.dataset.themeChanging = 'true';
      view.requestAnimationFrame(() => {
        view.requestAnimationFrame(() => {
          if (revision === themeChangeRevision) delete root.dataset.themeChanging;
        });
      });
    }
    root.dataset.theme = theme;
    root.dataset.scrollTheme = theme;
    root.classList.toggle('dark', theme === 'son-mai');
    root.style.colorScheme = theme === 'hoang-giay' ? 'light' : 'dark';
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', THEME_META_COLOR[theme]);
    }
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore private-browsing / quota errors
    }
  }
  for (const listener of [...themeListeners]) {
    listener(theme);
  }
}
