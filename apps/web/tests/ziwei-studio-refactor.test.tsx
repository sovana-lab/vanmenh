import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { ChartToolbar } from '../src/components/studio/ChartToolbar';
import { ReadingPrefsPopover } from '../src/components/studio/ReadingPrefsPopover';
import { StudioShell } from '../src/components/studio/StudioShell';
import { DEFAULT_READING_PREFS } from '../src/lib/readingPrefs';
import { DEMO_PRESETS } from '../src/lib/urlState';
import {
  DEFAULT_WORKSPACE_PREFS,
  type WorkspacePrefs,
} from '../src/lib/workspacePrefs';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('1024px') ? isDesktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

describe('Ziwei Studio UI Refactor — Workspace Customizer, Focus Controls & Dynamic SVG', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders Workspace Preset buttons, per-bar toggles, and chart star scale controls inside ReadingPrefsPopover', () => {
    const onChangeWorkspace = vi.fn();
    render(
      <ReadingPrefsPopover
        prefs={DEFAULT_READING_PREFS}
        onChange={vi.fn()}
        workspacePrefs={DEFAULT_WORKSPACE_PREFS}
        onChangeWorkspacePrefs={onChangeWorkspace}
      />,
    );

    fireEvent.click(screen.getByTestId('reading-prefs-trigger'));

    // 3 Workspace Presets
    const minimalBtn = screen.getByTestId('workspace-preset-minimal');
    expect(minimalBtn).toBeTruthy();
    fireEvent.click(minimalBtn);
    expect(onChangeWorkspace).toHaveBeenCalledWith(
      expect.objectContaining({
        preset: 'minimal',
        railMode: 'hidden',
        inspectorOpen: false,
      }),
    );

    // Chart star scale toggle
    const lgStarBtn = screen.getByTestId('chart-star-scale-lg');
    fireEvent.click(lgStarBtn);
    expect(onChangeWorkspace).toHaveBeenCalledWith(
      expect.objectContaining({
        chartStarScale: 'lg',
      }),
    );
  });

  it('hides desktop left rail when railMode is hidden and renders a floating restore button', () => {
    mockViewport(true);
    const onChangeWorkspace = vi.fn();
    const hiddenPrefs: WorkspacePrefs = {
      ...DEFAULT_WORKSPACE_PREFS,
      railMode: 'hidden',
    };

    render(
      <StudioShell
        theme="hoang-giay"
        audioPlaying={false}
        readingPrefs={DEFAULT_READING_PREFS}
        onChangeReadingPrefs={vi.fn()}
        workspacePrefs={hiddenPrefs}
        onChangeWorkspacePrefs={onChangeWorkspace}
        activeView="la-so"
        mobileActiveTab="la-so"
        profile={DEMO_PRESETS[0]!.profile}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onToggleAudio={vi.fn()}
        onNavigateHome={vi.fn()}
        onSelectView={vi.fn()}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>workspace content</div>
      </StudioShell>,
    );

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    const restoreBtn = screen.getByTestId('studio-rail-restore-btn');
    fireEvent.click(restoreBtn);
    expect(onChangeWorkspace).toHaveBeenCalledWith(
      expect.objectContaining({ railMode: 'expanded' }),
    );
  });

  it('renders 1-click Focus Mode toggle on ChartToolbar with glass chrome styling', () => {
    const onToggleInspector = vi.fn();
    render(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={2026}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        inspectorOpen={true}
        onToggleInspector={onToggleInspector}
        onToggleDaiVanScrubber={vi.fn()}
        onToggleDvMenh={vi.fn()}
        onToggleDvSihua={vi.fn()}
        onToggleLnSihua={vi.fn()}
        onChangeZoomPct={vi.fn()}
        onChangeMobileBoardMode={vi.fn()}
      />,
    );

    const toolbar = screen.getByTestId('studio-chart-toolbar');
    expect(toolbar.className).toContain('vm-glass-chrome');
    const focusBtn = screen.getByTestId('toolbar-focus-chart-btn');
    fireEvent.click(focusBtn);
    expect(onToggleInspector).toHaveBeenCalledTimes(1);
  });

  it('renders Nhị Hợp SVG sightline and 4-way Phi Hóa arrows (Lộc/Quyền/Khoa/Kỵ) inside Thiên Bàn', () => {
    const bundle = createMockBundle('saigon-1968');
    // Inject Phi Tinh incoming/outgoing flows for all 4 transforms on branch 0 (Tý)
    const sheet = structuredClone(bundle.activeSheet);
    sheet.palacesByBranch[0]!.incomingPhiTinh = [
      { fromBranchIndex: 4, fromBranchVi: 'Thìn', fromStemIndex: 0, fromStemVi: 'Giáp', fromPalaceName: 'Tài Bạch', transform: 'Hóa Lộc', starName: 'Liêm Trinh', relation: 'NHAP_CUNG' },
      { fromBranchIndex: 8, fromBranchVi: 'Thân', fromStemIndex: 0, fromStemVi: 'Giáp', fromPalaceName: 'Quan Lộc', transform: 'Hóa Quyền', starName: 'Phá Quân', relation: 'NHAP_CUNG' },
      { fromBranchIndex: 6, fromBranchVi: 'Ngọ', fromStemIndex: 0, fromStemVi: 'Giáp', fromPalaceName: 'Thiên Di', transform: 'Hóa Khoa', starName: 'Vũ Khúc', relation: 'NHAP_CUNG' },
      { fromBranchIndex: 2, fromBranchVi: 'Dần', fromStemIndex: 0, fromStemVi: 'Giáp', fromPalaceName: 'Phu Thê', transform: 'Hóa Kỵ', starName: 'Thái Dương', relation: 'NHAP_CUNG' },
    ];

    render(
      <PalaceEditorialSheet
        profileName="Test"
        gender="male"
        sheet={sheet}
        temporal={bundle.temporal}
        provenanceChips={bundle.allProvenanceChips}
        consensusMode={false}
        activeSilo="bac-phai-phi-tinh"
        targetYear={2026}
        selectedBranch={0}
        studioMode={true}
        hideInternalDrawer={true}
      />,
    );

    const sightlines = screen.getByTestId('laso-sightlines');
    const nhiHopPath = sightlines.querySelector('[data-sightline="nhi-hop"]');
    expect(nhiHopPath).toBeTruthy();

    const phiArrows = screen.getByTestId('laso-phi-tinh-arrows');
    expect(phiArrows.querySelector('[data-phi-transform="Hóa Lộc"]')).toBeTruthy();
    expect(phiArrows.querySelector('[data-phi-transform="Hóa Quyền"]')).toBeTruthy();
    expect(phiArrows.querySelector('[data-phi-transform="Hóa Khoa"]')).toBeTruthy();
    expect(phiArrows.querySelector('[data-phi-transform="Hóa Kỵ"]')).toBeTruthy();
  });
});
