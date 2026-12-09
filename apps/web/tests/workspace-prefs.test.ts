import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  applyWorkspacePrefsToDocument,
  applyWorkspacePreset,
  clampInspectorWidthPct,
  DEFAULT_WORKSPACE_PREFS,
  isDefaultWorkspacePrefs,
  normalizeWorkspacePrefs,
  readStoredWorkspacePrefs,
  WORKSPACE_PREFS_STORAGE_KEY,
} from '../src/lib/workspacePrefs';

describe('workspacePrefs', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-chart-density');
    document.documentElement.style.removeProperty('--vm-chart-star-scale');
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('provides balanced defaults giving the chart ~72% width', () => {
    expect(DEFAULT_WORKSPACE_PREFS).toEqual({
      preset: 'balanced',
      railMode: 'expanded',
      toolbarMode: 'full',
      inspectorOpen: true,
      inspectorWidthPct: 28,
      showDaiVanBar: false,
      chartStarScale: 'md',
      chartDensity: 'comfortable',
    });
    expect(isDefaultWorkspacePrefs(DEFAULT_WORKSPACE_PREFS)).toBe(true);
  });

  it('clamps inspectorWidthPct strictly to [22, 48]', () => {
    expect(clampInspectorWidthPct(5)).toBe(22);
    expect(clampInspectorWidthPct(22)).toBe(22);
    expect(clampInspectorWidthPct(32.6)).toBe(33);
    expect(clampInspectorWidthPct(95)).toBe(48);
    expect(clampInspectorWidthPct(Number.NaN)).toBe(DEFAULT_WORKSPACE_PREFS.inspectorWidthPct);
  });

  it('normalizes corrupted or partial raw storage payloads safely', () => {
    expect(normalizeWorkspacePrefs(null)).toEqual(DEFAULT_WORKSPACE_PREFS);
    expect(normalizeWorkspacePrefs('corrupt')).toEqual(DEFAULT_WORKSPACE_PREFS);
    expect(
      normalizeWorkspacePrefs({
        preset: 'unknown',
        railMode: 'hidden',
        toolbarMode: 'compact',
        inspectorOpen: false,
        inspectorWidthPct: 999,
        chartStarScale: 'lg',
        chartDensity: 'spacious',
      }),
    ).toEqual({
      preset: 'balanced',
      railMode: 'hidden',
      toolbarMode: 'compact',
      inspectorOpen: false,
      inspectorWidthPct: 48,
      showDaiVanBar: false,
      chartStarScale: 'lg',
      chartDensity: 'spacious',
    });
  });

  it('applies minimal, balanced, and expert presets cleanly', () => {
    const minimal = applyWorkspacePreset('minimal', DEFAULT_WORKSPACE_PREFS);
    expect(minimal.preset).toBe('minimal');
    expect(minimal.railMode).toBe('hidden');
    expect(minimal.toolbarMode).toBe('compact');
    expect(minimal.inspectorOpen).toBe(false);
    expect(minimal.showDaiVanBar).toBe(false);

    const balanced = applyWorkspacePreset('balanced', minimal);
    expect(balanced.preset).toBe('balanced');
    expect(balanced.railMode).toBe('collapsed');
    expect(balanced.toolbarMode).toBe('full');
    expect(balanced.inspectorOpen).toBe(true);
    expect(balanced.inspectorWidthPct).toBe(28);

    const expert = applyWorkspacePreset('expert', balanced);
    expect(expert.preset).toBe('expert');
    expect(expert.railMode).toBe('expanded');
    expect(expert.toolbarMode).toBe('full');
    expect(expert.inspectorOpen).toBe(true);
    expect(expert.inspectorWidthPct).toBe(34);
    expect(expert.showDaiVanBar).toBe(true);
  });

  it('injects chart star scale & density onto documentElement and persists to localStorage', () => {
    const custom = {
      ...DEFAULT_WORKSPACE_PREFS,
      chartStarScale: 'lg' as const,
      chartDensity: 'spacious' as const,
      inspectorWidthPct: 30,
    };

    applyWorkspacePrefsToDocument(custom, true);

    expect(document.documentElement.style.getPropertyValue('--vm-chart-star-scale')).toBe('1.14');
    expect(document.documentElement.dataset.chartDensity).toBe('spacious');
    expect(window.localStorage.getItem(WORKSPACE_PREFS_STORAGE_KEY)).toContain('"inspectorWidthPct":30');
    expect(readStoredWorkspacePrefs()).toEqual(custom);
  });
});
