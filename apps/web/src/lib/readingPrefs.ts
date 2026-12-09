export type ReadingFontId = 'modern' | 'book' | 'calligraphy';
export type ReadingSizeId = 'sm' | 'md' | 'lg' | 'xl';
export type ReadingSpacingId = 'normal' | 'relaxed';
export type ReadingModeId = 'plain' | 'expert';

export interface ReadingPrefs {
  font: ReadingFontId;
  size: ReadingSizeId;
  spacing: ReadingSpacingId;
  mode: ReadingModeId;
}

export const READING_PREFS_STORAGE_KEY = 'vanmenh.readingPrefs.v1';

export const DEFAULT_READING_PREFS: ReadingPrefs = {
  font: 'modern',
  size: 'md',
  spacing: 'normal',
  mode: 'plain',
};

export const READING_FONT_CSS: Record<ReadingFontId, string> = {
  modern: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
  book: "'Chiron Sung HK Variable', Georgia, serif",
  calligraphy: "'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif",
};

export const READING_DISPLAY_FONT_CSS: Record<ReadingFontId, string> = {
  modern: "'Chiron Sung HK Variable', Georgia, serif",
  book: "'Chiron Sung HK Variable', Georgia, serif",
  calligraphy: "'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif",
};

export const READING_ROOT_FONT_SIZE: Record<ReadingSizeId, string> = {
  sm: '15px',
  md: '16px',
  lg: '17.5px',
  xl: '19px',
};

export const READING_SIZE_SCALE: Record<ReadingSizeId, number> = {
  sm: 0.94,
  md: 1,
  lg: 1.12,
  xl: 1.24,
};

export const READING_SPACING_CONFIG: Record<
  ReadingSpacingId,
  { lineHeight: string; gap: string }
> = {
  normal: { lineHeight: '1.76', gap: '0.85rem' },
  relaxed: { lineHeight: '1.98', gap: '1.15rem' },
};

export function normalizeReadingPrefs(raw: unknown): ReadingPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_READING_PREFS };
  }
  const rec = raw as Record<string, unknown>;
  const font: ReadingFontId =
    rec.font === 'book' || rec.font === 'calligraphy' ? rec.font : 'modern';
  const size: ReadingSizeId =
    rec.size === 'sm' || rec.size === 'lg' || rec.size === 'xl' ? rec.size : 'md';
  const spacing: ReadingSpacingId =
    rec.spacing === 'relaxed' ? 'relaxed' : 'normal';
  const mode: ReadingModeId =
    rec.mode === 'expert' ? 'expert' : 'plain';
  return { font, size, spacing, mode };
}

export function isDefaultReadingPrefs(prefs: ReadingPrefs): boolean {
  return (
    prefs.font === DEFAULT_READING_PREFS.font &&
    prefs.size === DEFAULT_READING_PREFS.size &&
    prefs.spacing === DEFAULT_READING_PREFS.spacing &&
    prefs.mode === DEFAULT_READING_PREFS.mode
  );
}

export function readStoredReadingPrefs(): ReadingPrefs {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_READING_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(READING_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_READING_PREFS };
    return normalizeReadingPrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_READING_PREFS };
  }
}

export function applyReadingPrefsToDocument(
  prefs: ReadingPrefs,
  persist = true,
): void {
  const safe = normalizeReadingPrefs(prefs);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.readingFont = safe.font;
    root.dataset.readingSize = safe.size;
    root.dataset.readingSpacing = safe.spacing;
    root.dataset.readingMode = safe.mode;
    root.style.setProperty('--vm-reading-font', READING_FONT_CSS[safe.font]);
    root.style.setProperty('--vm-reading-scale', String(READING_SIZE_SCALE[safe.size]));
    const sp = READING_SPACING_CONFIG[safe.spacing];
    root.style.setProperty('--vm-reading-leading', sp.lineHeight);
    root.style.setProperty('--vm-reading-gap', sp.gap);
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(READING_PREFS_STORAGE_KEY, JSON.stringify(safe));
    } catch {
      // Ignore private-browsing / quota denials
    }
  }
}
