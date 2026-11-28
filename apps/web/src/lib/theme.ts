export type SacredTheme = 'son-mai' | 'hoang-giay';

export const THEME_STORAGE_KEY = 'vanmenh.theme.v2';

export const THEME_META_COLOR: Record<SacredTheme, string> = {
  'son-mai': '#110D0A',
  'hoang-giay': '#FAF6EE',
};

export function normalizeSacredTheme(value: unknown): SacredTheme {
  return value === 'son-mai' ? 'son-mai' : 'hoang-giay';
}

export function readStoredTheme(): SacredTheme {
  if (typeof window === 'undefined') return 'hoang-giay';
  try {
    return normalizeSacredTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'hoang-giay';
  }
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
