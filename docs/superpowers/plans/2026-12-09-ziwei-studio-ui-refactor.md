# Ziwei Studio UI Refactor (Crisp Paper, Translucent Chrome, Resizable Workspace & Dynamic SVG) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (inline) or `superpowers:subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the Vận Mệnh Ziwei Studio UI to eliminate warm-yellow eye strain, give the 4×4 Ziwei chart dominant screen real estate (~70–75% width / 1080px focus mode), add controlled glassmorphic chrome with crisp opaque white palace cells, provide persistent per-bar workspace customization + resizable inspector, and enrich center Thiên Bàn SVG visualizations with Nhị Hợp + 4-way Phi Hóa arrows.

**Architecture:** Introduce a dedicated, `localStorage`-persisted `workspacePrefs` module (`preset`, `railMode`, `toolbarMode`, `inspectorOpen`, `inspectorWidthPct`, `showDaiVanBar`, `chartStarScale`, `chartDensity`) alongside `readingPrefs`, apply CSS custom properties for crisp cool-neutral light palette + frosted-glass chrome (`--glass-surface`, `--glass-border`, `--glass-blur`) while keeping 12 palace cells opaque `#FFFFFF`, wire drag-resizing & focus toggle in `EastApp.tsx`, and extend `PalaceEditorialSheet.tsx`'s existing `400×400` Thiên Bàn SVG overlay with Nhị Hợp and all 4 Phi Hóa (`Hóa Lộc`, `Hóa Quyền`, `Hóa Khoa`, `Hóa Kỵ`) directional vectors.

**Tech Stack:** React 19, TypeScript 5.7, Tailwind CSS v4, Motion (`motion/react`), Lucide React, Vitest + React Testing Library.

**Spec:** Approved `/grill-me` Design Brief (2026-12-09) — Wave 1 Ziwei Studio UI Refactor.

## Global Constraints
- Preserve all existing `data-testid` hooks and default `studio-left-rail` (`w-[224px]` / `w-[60px]` + `vanmenh.railCollapsed.v1`) behavior so `v5-studio-shell.test.tsx` and `v5-split-studio.test.tsx` stay green.
- Light theme (`hoang-giay` default) MUST use crisp neutral white/cool-slate surfaces (`#FFFFFF` / `#F8FAFC`) with zero pale-yellow backgrounds or low-contrast amber text; Hành Thổ uses deep readable ochre `#7C4A15`.
- Glassmorphism (`backdrop-filter: blur`) applies ONLY to outer chrome (chart frame, floating toolbar, left rail, inspector panel, floating toggle) — the 12 palace cells MUST remain opaque `#FFFFFF` for zero eye strain.
- Zero new runtime npm dependencies; all state persisted safely in `localStorage` with try/catch fallback for private browsing.
- Respect `prefers-reduced-motion` (`useReducedMotion()`).

## Review Focus
- Corrupted/partial JSON in `localStorage` (`vanmenh.workspacePrefs.v1`) must normalize cleanly back to safe defaults without crashing.
- Drag-resizing the inspector panel on desktop must clamp `inspectorWidthPct` strictly within `[22, 48]` so neither the 4×4 chart nor the inspector collapses to unusable width.
- Toggling "Tối giản" (Focus Mode) preset must hide left rail + inspector + compact toolbar cleanly and always show a visible floating restore button (`data-testid="studio-restore-bars-btn"` or inspector pill) so users can never get trapped.
- Changing `chartStarScale` (`compact` / `normal` / `large`) must scale `.laso-major-star-name` and `.laso-minor-star-item` via `--vm-chart-star-scale` without breaking the 4×4 CSS grid geometry.
- Nhị Hợp + 4-way Phi Hóa SVG overlays must render valid `path` strings inside the `[100..300]` Thiên Bàn perimeter for all 12 branches (`0..11`) without slashing across palace text.

---

### Task 1: Workspace Preferences Model & Persistence (`workspacePrefs.ts`)

**Files:**
- Create: `apps/web/src/lib/workspacePrefs.ts`
- Test: `apps/web/tests/workspace-prefs.test.ts`

**Interfaces:**
- Produces:
  - `WorkspacePresetId = 'minimal' | 'balanced' | 'expert'`
  - `RailMode = 'expanded' | 'collapsed' | 'hidden'`
  - `ToolbarMode = 'full' | 'compact' | 'hidden'`
  - `ChartDensityId = 'compact' | 'comfortable' | 'spacious'`
  - `ChartStarScaleId = 'sm' | 'md' | 'lg'`
  - `WorkspacePrefs` interface, `DEFAULT_WORKSPACE_PREFS`, `WORKSPACE_PRESETS`
  - `normalizeWorkspacePrefs(raw: unknown): WorkspacePrefs`
  - `applyWorkspacePreset(preset: WorkspacePresetId, current: WorkspacePrefs): WorkspacePrefs`
  - `clampInspectorWidthPct(pct: number): number`
  - `readStoredWorkspacePrefs(): WorkspacePrefs`
  - `applyWorkspacePrefsToDocument(prefs: WorkspacePrefs, persist?: boolean): void`

- [ ] **Step 1: Write failing unit tests in `apps/web/tests/workspace-prefs.test.ts`**
  - Test default values (`inspectorWidthPct: 28`, `inspectorOpen: true`, `railMode: 'expanded'`, `toolbarMode: 'full'`, `chartStarScale: 'md'`).
  - Test `normalizeWorkspacePrefs` with `null`, invalid types, out-of-range `inspectorWidthPct` (e.g. `5` -> `22`, `90` -> `48`).
  - Test `applyWorkspacePreset('minimal', ...)` sets `railMode: 'hidden'`, `toolbarMode: 'compact'`, `inspectorOpen: false`, `showDaiVanBar: false`.
  - Test `applyWorkspacePreset('balanced', ...)` sets `railMode: 'collapsed'`, `toolbarMode: 'full'`, `inspectorOpen: true`, `inspectorWidthPct: 28`.
  - Test `applyWorkspacePreset('expert', ...)` sets `railMode: 'expanded'`, `toolbarMode: 'full'`, `inspectorOpen: true`, `inspectorWidthPct: 34`, `showDaiVanBar: true`.
  - Test `applyWorkspacePrefsToDocument` sets `--vm-chart-star-scale` and `data-chart-density` on `document.documentElement` and persists to `localStorage`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `pnpm --filter @vanmenh/web test -- tests/workspace-prefs.test.ts`
  - Expected: FAIL (`Cannot find module '../src/lib/workspacePrefs'`).

- [ ] **Step 3: Implement `apps/web/src/lib/workspacePrefs.ts`**
  - Implement types, presets, clamping (`[22, 48]`), normalization, `localStorage` read/write (`vanmenh.workspacePrefs.v1`), and CSS variable injection (`--vm-chart-star-scale`: `sm=0.92`, `md=1`, `lg=1.14`, `data-chart-density`).

- [ ] **Step 4: Run test to verify it passes**
  - Run: `pnpm --filter @vanmenh/web test -- tests/workspace-prefs.test.ts`
  - Expected: PASS.

---

### Task 2: Crisp Neutral Paper Palette, Controlled Glass Chrome & Chart Star Scaling (`app.css`)

**Files:**
- Modify: `apps/web/src/styles/app.css` (Light theme tokens, glass chrome utility classes, `.laso-grid` frame & cell opacity, `--vm-chart-star-scale` / `data-chart-density` rules)
- Test: `apps/web/tests/ziwei-studio-refactor.test.tsx` (CSS token & class smoke assertions)

**Interfaces:**
- Produces CSS tokens & classes:
  - Light theme crisp palette: `--bg-abyss: #EEF2F6`, `--bg-canvas: #F8FAFC`, `--bg-surface: #FFFFFF`, `--bg-recessed: #F1F5F9`, `--border-fine: #E2E8F0`, `--border-strong: #CBD5E1`, `--ink-frame: #334155`, `--ink-deep: #0F172A`, `--ink-secondary: #334155`, `--ink-muted: #64748B`.
  - Accent tokens: `--vermilion-anchor: #B91C1C`, `--astral-gold: #0F766E` (or deep bronze `#7C4A15` for earthy Thổ `--elem-tho: #7C4A15`, eliminating pale yellow).
  - Translucent chrome tokens: `--glass-surface: rgba(255, 255, 255, 0.78)`, `--glass-border: rgba(148, 163, 184, 0.35)`, `--glass-ring: rgba(185, 28, 28, 0.22)`, `--glass-shadow: 0 8px 30px rgba(15, 23, 42, 0.06)`.
  - `.vm-glass-chrome` (translucent frosted backdrop + subtle highlight border), `.laso-grid-shell` (translucent outer glass bezel framing opaque `#FFFFFF` `.laso-palace` cells).
  - `.laso-major-star-name` and `.laso-minor-star-item` scaled cleanly by `var(--vm-chart-star-scale, 1)` + `[data-chart-density]` padding rules.

- [ ] **Step 1: Update light theme tokens and add glass chrome & star-scale CSS in `apps/web/src/styles/app.css`**
  - Replace warm yellowish `#F2EDE3`/`#FAF8F4`/`#FFFDF9`/`#F8F2E4` light theme surfaces with crisp cool-neutral `#EEF2F6`/`#F8FAFC`/`#FFFFFF`/`#F1F5F9`.
  - Replace washed-out yellow `--elem-tho` with crisp high-contrast earthy brown `#7C4A15` on `#FEF3C7`/`#FAF5EB` soft tint.
  - Add `.vm-glass-chrome`, `.laso-glass-frame`, active palace translucent focus ring, and `var(--vm-chart-star-scale, 1)` typography scaling on `.laso-major-star-name` & `.laso-minor-star-item`.

- [ ] **Step 2: Run existing web tests to verify zero CSS/test regressions**
  - Run: `pnpm --filter @vanmenh/web test -- tests/visual-overhaul-r3.test.tsx tests/v5-studio-shell.test.tsx`
  - Expected: PASS.

---

### Task 3: Workspace Customizer Popover & Per-Bar Controls (`ReadingPrefsPopover.tsx`, `StudioShell.tsx`, `ChartToolbar.tsx`)

**Files:**
- Modify: `apps/web/src/components/studio/ReadingPrefsPopover.tsx`
- Modify: `apps/web/src/components/studio/StudioShell.tsx`
- Modify: `apps/web/src/components/studio/ChartToolbar.tsx`
- Test: `apps/web/tests/ziwei-studio-refactor.test.tsx`

**Interfaces:**
- Consumes: `WorkspacePrefs`, `WORKSPACE_PRESETS`, `applyWorkspacePreset` from `apps/web/src/lib/workspacePrefs.ts`.
- Produces:
  - `ReadingPrefsPopover` accepts optional `workspacePrefs` & `onChangeWorkspacePrefs` props and renders a "Bố cục & Thanh công cụ" section with:
    - 3 Preset buttons (`Tối giản`, `Cân bằng`, `Chuyên sâu`)
    - Bar visibility toggles: Menu trái (`Mở`/`Gọn`/`Ẩn`), Toolbar trên (`Đủ`/`Gọn`/`Ẩn`), Panel Luận Giải (`Hiện`/`Ẩn`), Đại Vận (`Hiện`/`Ẩn`)
    - Star font size (`Nhỏ`/`Vừa`/`Lớn`) & Palace density (`Gọn`/`Vừa`/`Thoáng`)
  - `StudioShell` accepts optional `workspacePrefs` & `onChangeWorkspacePrefs`:
    - Applies `.vm-glass-chrome` to left rail.
    - When `railMode === 'hidden'` on desktop, hides `<aside>` and renders a clean floating translucent restore button (`data-testid="studio-rail-restore-btn"`).
    - Keeps `railCollapsed` synced with `vanmenh.railCollapsed.v1`.
  - `ChartToolbar` accepts optional `toolbarMode` (`'full' | 'compact' | 'hidden'`), `inspectorOpen`, `onToggleInspector`, `onSelectFocusMode`:
    - Applies `.vm-glass-chrome`.
    - Adds 1-click **Focus / Toàn Lá Số** toggle button (`data-testid="toolbar-focus-chart-btn"`) to collapse/restore the right inspector immediately.

- [ ] **Step 1: Write failing component tests in `apps/web/tests/ziwei-studio-refactor.test.tsx`**
  - Test preset buttons in `ReadingPrefsPopover` switch to `'minimal'`, hiding left rail and inspector, and rendering the floating restore button.
  - Test clicking `toolbar-focus-chart-btn` toggles inspector visibility and centers the chart up to `max-w-[1120px]`.
  - Test star scale buttons update `--vm-chart-star-scale` on `document.documentElement`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `pnpm --filter @vanmenh/web test -- tests/ziwei-studio-refactor.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement updates in `ReadingPrefsPopover.tsx`, `StudioShell.tsx`, and `ChartToolbar.tsx`**
  - Wire optional props with safe defaults so all existing callers and tests keep working seamlessly.

- [ ] **Step 4: Run tests to verify they pass**
  - Run: `pnpm --filter @vanmenh/web test -- tests/ziwei-studio-refactor.test.tsx tests/v5-studio-shell.test.tsx tests/personalization-and-coin-ritual.test.tsx`
  - Expected: PASS.

---

### Task 4: Large Default Chart Layout & Drag-Resizable Inspector (`EastApp.tsx`)

**Files:**
- Modify: `apps/web/src/east/EastApp.tsx`
- Test: `apps/web/tests/ziwei-studio-refactor.test.tsx`

**Interfaces:**
- Consumes: `readStoredWorkspacePrefs`, `applyWorkspacePrefsToDocument`, `clampInspectorWidthPct` from `apps/web/src/lib/workspacePrefs.ts`.
- Produces:
  - Replaces hardcoded `lg:grid-cols-[minmax(0,58%)_minmax(0,42%)]` with dynamic split layout:
    - Default `inspectorWidthPct = 28` → **72% chart / 28% inspector** on desktop!
    - Interactive vertical drag resize handle (`role="separator"`, `aria-orientation="vertical"`, `data-testid="studio-split-resizer"`) between chart and inspector with mouse/pointer drag + keyboard Left/Right arrow support.
    - When `inspectorOpen === false`, chart expands to centered `max-w-[1120px] mx-auto w-full` (crisp `tuvi.vn`-scale readability) with a floating frosted-glass button (`data-testid="studio-open-inspector-btn"`) to slide/reopen the inspector.
    - When `toolbarMode === 'hidden'`, shows a minimal floating pill to restore the toolbar.

- [ ] **Step 1: Add failing test for dynamic split width, drag-resizer `aria-valuenow`, and collapsed-inspector full-width chart mode in `apps/web/tests/ziwei-studio-refactor.test.tsx`**
  - Verify `studio-split-resizer` renders with default `aria-valuenow="28"` and responds to `ArrowLeft`/`ArrowRight` keyboard resize.
  - Verify clicking focus toggle hides inspector and exposes `studio-open-inspector-btn`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `pnpm --filter @vanmenh/web test -- tests/ziwei-studio-refactor.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement resizable split workspace & `workspacePrefs` wiring in `apps/web/src/east/EastApp.tsx`**
  - Keep `data-testid="studio-split-workspace"` intact for `v5-split-studio.test.tsx`.

- [ ] **Step 4: Run tests to verify they pass**
  - Run: `pnpm --filter @vanmenh/web test -- tests/ziwei-studio-refactor.test.tsx tests/v5-split-studio.test.tsx`
  - Expected: PASS.

---

### Task 5: Dynamic Thiên Bàn SVG Overlay (Tam Phương Tứ Chính + Nhị Hợp + 4-Way Phi Hóa Arrows) (`PalaceEditorialSheet.tsx`)

**Files:**
- Modify: `apps/web/src/components/PalaceEditorialSheet.tsx`
- Test: `apps/web/tests/ziwei-studio-refactor.test.tsx`

**Interfaces:**
- Enhances `sightlineData` and `phiArrowPaths` inside `PalaceEditorialSheet.tsx`:
  - Adds **Nhị Hợp** (`NHI_HOP_BY_BRANCH = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]`) dashed teal/blue path (`data-sightline="nhi-hop"`) + vertex anchor dot.
  - Upgrades **Xung Chiếu** stroke to crisp deep teal (`var(--jade-ink)`) instead of washed-out gold.
  - Expands `phiArrowPaths` from Lộc+Kỵ to all **4 Phi Hóa** (`Hóa Lộc`, `Hóa Quyền`, `Hóa Khoa`, `Hóa Kỵ`) with distinct high-contrast arrow markers (`vm-phi-arrow-loc`, `vm-phi-arrow-quyen`, `vm-phi-arrow-khoa`, `vm-phi-arrow-ky`) and works cleanly on hover or click of any palace.
  - Wraps the 4×4 `.laso-grid` in `.laso-glass-frame` (translucent outer bezel framing opaque `#FFFFFF` palace cells).

- [ ] **Step 1: Add failing tests for Nhị Hợp SVG path (`data-sightline="nhi-hop"`) and 4-way Phi Hóa markers in `apps/web/tests/ziwei-studio-refactor.test.tsx`**
  - Render `PalaceEditorialSheet` with a selected branch (e.g. Tý = `0`), assert `data-sightline="nhi-hop"` connects Tý↔Sửu inside `laso-sightlines`.
  - Render with `bac-phai-phi-tinh` and incoming/outgoing Quyền & Khoa flows, assert `data-phi-transform="Hóa Quyền"` and `data-phi-transform="Hóa Khoa"` paths render.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `pnpm --filter @vanmenh/web test -- tests/ziwei-studio-refactor.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Nhị Hợp + 4-way Phi Hóa SVG vectors & `.laso-glass-frame` in `apps/web/src/components/PalaceEditorialSheet.tsx`**

- [ ] **Step 4: Run full web verification suite**
  - Run: `pnpm --filter @vanmenh/web typecheck`
  - Run: `pnpm --filter @vanmenh/web test`
  - Run: `pnpm --filter @vanmenh/web build`
  - Expected: 0 typecheck errors, all tests PASS, production build exits 0.
