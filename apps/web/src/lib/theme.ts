import { resolveRoute } from './router';

export type SacredTheme = 'son-mai' | 'hoang-giay';

export const THEME_STORAGE_KEY = 'vanmenh.theme.v2';

export const THEME_META_COLOR: Record<SacredTheme, string> = {
  'son-mai': '#070708',
  'hoang-giay': '#FAF6EE',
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

export function getDefaultThemeForRoute(pathname: string, search = '', hash = ''): SacredTheme {
  const { route } = resolveRoute(pathname, search, hash);
  return route === 'studio' ? 'son-mai' : 'hoang-giay';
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
    const isSwitch = Boolean(root.dataset.theme && root.dataset.theme !== theme);
    if (isSwitch) {
      root.classList.add('vm-theme-switching');
    }
    root.dataset.theme = theme;
    root.dataset.scrollTheme = theme;
    root.style.colorScheme = theme === 'hoang-giay' ? 'light' : 'dark';
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', THEME_META_COLOR[theme]);
    }
    if (isSwitch) {
      // ponytail: flush style recalc with transitions disabled so theme switch never paints mid-fade low-contrast colors
      void root.offsetHeight;
      if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => {
          root.classList.remove('vm-theme-switching');
        });
      } else {
        root.classList.remove('vm-theme-switching');
      }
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
