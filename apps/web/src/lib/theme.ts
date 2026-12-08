export type SacredTheme = 'son-mai' | 'hoang-giay';

export const THEME_STORAGE_KEY = 'vanmenh.theme.v4';

export const THEME_META_COLOR: Record<SacredTheme, string> = {
  'son-mai': '#12110F',
  'hoang-giay': '#FAF8F4',
};

export function normalizeSacredTheme(value: unknown): SacredTheme {
  return value === 'son-mai' ? 'son-mai' : 'hoang-giay';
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
  return 'hoang-giay';
}

export function readStoredTheme(pathname?: string, search?: string, hash?: string): SacredTheme {
  if (typeof window === 'undefined') return 'hoang-giay';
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

export function applySacredThemeToDocument(theme: SacredTheme, persist = true): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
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
}
