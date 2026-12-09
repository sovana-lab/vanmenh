export type WorkspacePresetId = 'minimal' | 'balanced' | 'expert';
export type RailMode = 'expanded' | 'collapsed' | 'hidden';
export type ToolbarMode = 'full' | 'compact' | 'hidden';
export type ChartStarScaleId = 'sm' | 'md' | 'lg';
export type ChartDensityId = 'compact' | 'comfortable' | 'spacious';

export interface WorkspacePrefs {
  preset: WorkspacePresetId;
  railMode: RailMode;
  toolbarMode: ToolbarMode;
  inspectorOpen: boolean;
  inspectorWidthPct: number;
  showDaiVanBar: boolean;
  chartStarScale: ChartStarScaleId;
  chartDensity: ChartDensityId;
}

export const WORKSPACE_PREFS_STORAGE_KEY = 'vanmenh.workspacePrefs.v1';
export const MIN_INSPECTOR_WIDTH_PCT = 22;
export const MAX_INSPECTOR_WIDTH_PCT = 48;

export const DEFAULT_WORKSPACE_PREFS: WorkspacePrefs = {
  preset: 'balanced',
  railMode: 'expanded',
  toolbarMode: 'full',
  inspectorOpen: true,
  inspectorWidthPct: 28,
  showDaiVanBar: false,
  chartStarScale: 'md',
  chartDensity: 'comfortable',
};

export const CHART_STAR_SCALE_VALUE: Record<ChartStarScaleId, number> = {
  sm: 0.92,
  md: 1,
  lg: 1.14,
};

export const WORKSPACE_PRESETS: ReadonlyArray<{
  id: WorkspacePresetId;
  label: string;
  hint: string;
}> = [
  { id: 'minimal', label: 'Tối giản', hint: 'Chỉ lá số lớn kiểu tuvi.vn' },
  { id: 'balanced', label: 'Cân bằng', hint: 'Lá số 72% + luận giải gọn' },
  { id: 'expert', label: 'Chuyên sâu', hint: 'Đủ thanh công cụ + Đại Vận' },
];

export function clampInspectorWidthPct(pct: number): number {
  if (!Number.isFinite(pct)) return DEFAULT_WORKSPACE_PREFS.inspectorWidthPct;
  const rounded = Math.round(pct);
  return Math.max(MIN_INSPECTOR_WIDTH_PCT, Math.min(MAX_INSPECTOR_WIDTH_PCT, rounded));
}

export function normalizeWorkspacePrefs(raw: unknown): WorkspacePrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_WORKSPACE_PREFS };
  }
  const rec = raw as Record<string, unknown>;
  const preset: WorkspacePresetId =
    rec.preset === 'minimal' || rec.preset === 'expert' ? rec.preset : 'balanced';
  const railMode: RailMode =
    rec.railMode === 'collapsed' || rec.railMode === 'hidden' ? rec.railMode : 'expanded';
  const toolbarMode: ToolbarMode =
    rec.toolbarMode === 'compact' || rec.toolbarMode === 'hidden' ? rec.toolbarMode : 'full';
  const inspectorOpen =
    typeof rec.inspectorOpen === 'boolean' ? rec.inspectorOpen : DEFAULT_WORKSPACE_PREFS.inspectorOpen;
  const inspectorWidthPct =
    typeof rec.inspectorWidthPct === 'number'
      ? clampInspectorWidthPct(rec.inspectorWidthPct)
      : DEFAULT_WORKSPACE_PREFS.inspectorWidthPct;
  const showDaiVanBar =
    typeof rec.showDaiVanBar === 'boolean' ? rec.showDaiVanBar : DEFAULT_WORKSPACE_PREFS.showDaiVanBar;
  const chartStarScale: ChartStarScaleId =
    rec.chartStarScale === 'sm' || rec.chartStarScale === 'lg' ? rec.chartStarScale : 'md';
  const chartDensity: ChartDensityId =
    rec.chartDensity === 'compact' || rec.chartDensity === 'spacious'
      ? rec.chartDensity
      : 'comfortable';

  return {
    preset,
    railMode,
    toolbarMode,
    inspectorOpen,
    inspectorWidthPct,
    showDaiVanBar,
    chartStarScale,
    chartDensity,
  };
}

export function applyWorkspacePreset(
  preset: WorkspacePresetId,
  current: WorkspacePrefs,
): WorkspacePrefs {
  if (preset === 'minimal') {
    return {
      ...current,
      preset: 'minimal',
      railMode: 'hidden',
      toolbarMode: 'compact',
      inspectorOpen: false,
      showDaiVanBar: false,
    };
  }
  if (preset === 'expert') {
    return {
      ...current,
      preset: 'expert',
      railMode: 'expanded',
      toolbarMode: 'full',
      inspectorOpen: true,
      inspectorWidthPct: 34,
      showDaiVanBar: true,
    };
  }
  return {
    ...current,
    preset: 'balanced',
    railMode: 'collapsed',
    toolbarMode: 'full',
    inspectorOpen: true,
    inspectorWidthPct: 28,
    showDaiVanBar: false,
  };
}

export function isDefaultWorkspacePrefs(prefs: WorkspacePrefs): boolean {
  return (
    prefs.preset === DEFAULT_WORKSPACE_PREFS.preset &&
    prefs.railMode === DEFAULT_WORKSPACE_PREFS.railMode &&
    prefs.toolbarMode === DEFAULT_WORKSPACE_PREFS.toolbarMode &&
    prefs.inspectorOpen === DEFAULT_WORKSPACE_PREFS.inspectorOpen &&
    prefs.inspectorWidthPct === DEFAULT_WORKSPACE_PREFS.inspectorWidthPct &&
    prefs.showDaiVanBar === DEFAULT_WORKSPACE_PREFS.showDaiVanBar &&
    prefs.chartStarScale === DEFAULT_WORKSPACE_PREFS.chartStarScale &&
    prefs.chartDensity === DEFAULT_WORKSPACE_PREFS.chartDensity
  );
}

export function readStoredWorkspacePrefs(): WorkspacePrefs {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_WORKSPACE_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WORKSPACE_PREFS };
    return normalizeWorkspacePrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_WORKSPACE_PREFS };
  }
}

export function applyWorkspacePrefsToDocument(
  prefs: WorkspacePrefs,
  persist = true,
): void {
  const safe = normalizeWorkspacePrefs(prefs);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.chartDensity = safe.chartDensity;
    root.style.setProperty(
      '--vm-chart-star-scale',
      String(CHART_STAR_SCALE_VALUE[safe.chartStarScale]),
    );
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(WORKSPACE_PREFS_STORAGE_KEY, JSON.stringify(safe));
    } catch {
      // Ignore private-browsing / quota denials
    }
  }
}
