# Vận Mệnh 5-Realm Spatial Layout, 3D Architecture & Classical Typography Plan

> **For agentic workers:** Execute tasks cleanly across disjoint file boundaries, verifying build/typecheck/tests/E2E + live Vercel Preview on Galaxy A03s (`SM-A037F`) before atomic merge to `main`.

**Goal:** Synchronize all 5 realms (`I Thiên thời`, `II Ngày sinh`, `III Khảo giờ`, `IV Luận giải`, `V Gieo quẻ`) onto one non-occluding responsive spatial architecture, eliminate mobile WebGL occlusion and VRAM/GPU stalls on Helio P35 / iOS Safari, and restore crisp classical-spiritual Vietnamese typography with zero live-site disruption.

**Architecture:** Retain one persistent `<Canvas>` at root (`100svh` on mobile) whose camera projection tracks a measured DOM `.vm-stage-slot` via `ResizeObserver` + `PerspectiveCamera.setViewOffset`, coupled to a 3-state `frameloop="demand"` governor (`active` / `idle` / `suspended` 0fps) and `mobile-lite` GPU tier with bounded LRU textures. Unify Desktop (`>= 1024px`) onto a centered single-axis Realm I + 40/60 sticky split Realms II–V, and Mobile (`< 1024px`) onto a dedicated top 3D stage band + opaque raised content sheet (with Realm II mobile paused at 0fps/0px for soft-keyboard safety).

**Tech Stack:** React 18, TypeScript, Vite 6, Three.js / `@react-three/fiber`, Motion, local `@fontsource-variable/chiron-sung-hk`, `@fontsource/lxgw-wenkai-tc`, `@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono`, Playwright + `@axe-core/playwright`.

**Spec:** `C:/Users/Admin/.gemini/antigravity/brain/d5264d6a-092c-4311-b579-7d55feec9c9e/concepts_brief.md`

## Global Constraints
- Rollback anchor: `main` SHA `0f15859a5281d536b5aa91cef1124289c6370121`, live Vercel deploy `dpl_BtJCkMFpEn3Lvepx4LyPH856qGq9`.
- Branch & rollout: develop on `feat/5-realm-spatial-typography`, verify Vercel Preview on real Galaxy A03s (`R9PT609NVNT`) + Playwright before atomic squash-merge to `main`.
- Entry JS bundle: `apps/web/dist/assets/index-*.js` strictly `< 280,000 B`, `0` `.map` files, `0` external requests (CSP `font-src 'self' data:`).
- 100% backward compatibility for `#hash` URLs (`urlState.ts`), `localStorage` (`vanmenh.savedProfiles.v1`, `vanmenh.theme.v1`, `vanmenh.sacredAudioEnabled.v1`), and `/api/*`.
- WCAG 2.1 AA (`axeCount === 0`), `0px` horizontal overflow across `360–1440px`, `>= 44×44px` interactive controls, `>= 16px` mobile inputs/selects.

## Review Focus
1. Legacy shared group `#hash` URLs (`#step=1`, `#step=2`, `#step=3`, stale `ly=1968`, `?query`) must hydrate to exact expected realms without breaking.
2. Mobile soft keyboard opening in Realm II (`#vm-day`, `LocationAutocomplete`) must trigger `0` WebGL buffer reallocations and keep autocomplete options reachable above keyboard.
3. Switching rapidly across all 5 realms, 3 presets, and 2 themes on Galaxy A03s (`SM-A037F`) must stay `<= 24` cached textures, `0` permanent WebGL context loss, and pause at `0fps` during long reading.
4. Clicking `V Gieo quẻ` with NO birth profile must NEVER display a dummy `01/01/1995` Bát Tự chart above Lục Hào; clicking `V Gieo quẻ` WITH a birth profile must open Gieo Quẻ expanded by default with an explicit toggle to Bát Tự.
5. `Water Brush` removal must stay atomic across `fonts.css`, `main.tsx`, `theme.css`, `posterFontCss.ts`, `RetinaPosterModal.tsx`, `_helpers.mjs`, and `audit-live.mjs`, with explicit `unicode-range` preventing `latin-ext` from shadowing Vietnamese diacritics.

---

### Task 1: Typography Stratification, `@font-face` Unicode-Range Fix & Rollout Guards
- **Files:** `apps/web/src/styles/fonts.css`, `apps/web/src/main.tsx`, `apps/web/src/lib/posterFontCss.ts`, `apps/web/src/components/RetinaPosterModal.tsx`, `apps/web/vite.config.ts`, `vercel.json`, `.github/workflows/ci.yml`
- **Deliverable:** Zero `Water Brush`, explicit WOFF2 `unicode-range` blocks in `fonts.css` (`Chiron Sung HK Variable` normal + italic with `latin-ext`, `LXGW WenKai TC` 400/700, `Be Vietnam Pro` 400/500/600/700, `JetBrains Mono` 400), `vite:preloadError` one-shot guard in `main.tsx`, `Cache-Control: public, max-age=0, must-revalidate` for `/` in `vercel.json`, `< 280,000 B` gate in CI.

### Task 2: 3D Sanctuary Engine Overhaul (`stageAnchor` + `setViewOffset` + Dynamic Frameloop + VRAM/Helio P35 Diet)
- **Files:** `apps/web/src/lib/stageAnchor.ts`, `apps/web/src/lib/qualityGovernor.ts`, `apps/web/src/three/proceduralMaterials.ts`, `apps/web/src/three/SacredAtmosphere.tsx`, `apps/web/src/three/NgocLuAstrolabe3D.tsx`, `apps/web/src/three/KimSachPalaceOrbit3D.tsx`, `apps/web/src/three/RealmRelics3D.tsx`, `apps/web/src/three/SacredSanctuaryCanvas.tsx`
- **Deliverable:** DOM-slot `setViewOffset` framing with zero hardcoded CSS math, 3-state `frameloop="demand"` governor (`0fps` when occluded/Realm II mobile/modal/hidden), `mobile-lite` tier catching 8-core Helio P35, bounded LRU `textureCache <= 24`, single static branch ring texture + highlight wedge, `webglcontextrestored` recovery, `window.__VANMENH_3D_METRICS__` `Box3` screen projection, `document.fonts.ready` canvas texture sync.

### Task 3: Unified 5-Realm Spatial Shell, Mobile Non-Occluding Layout & Realm I–V UX Fixes
- **Files:** `apps/web/src/styles/theme.css`, `apps/web/src/App.tsx`, `apps/web/src/components/ThienThoiThresholdOverlay.tsx`, `apps/web/src/components/Step1Calibration.tsx`, `apps/web/src/components/Step2Rectification.tsx`, `apps/web/src/components/Step3Synthesis.tsx`, `apps/web/src/components/SacPhongScrollReader.tsx`, `apps/web/src/components/BaziLiuyaoPanel.tsx`, `apps/web/src/components/SacredMicroInteractions.tsx`
- **Deliverable:** 3 clean breakpoints (`<768`, `768–1023`, `>=1024`), cascade clobber fixed, `--z-*` ladder, `<= 2`-row mobile header (`<= 96px`) even with chart loaded, opacity-only realm transitions preserving `position: sticky`, Realm I single vertical sacred axis (top-right `Khâm Thiên Giám` box removed), Realm II keyboard-safe mobile form with 0px 3D reservation, Realm III 40/60 split + unobstructed 12 lamps + blind consistency, Realm IV deduplicated controls + compact mobile 3D band with 1-tap `"Thu gọn 3D"`, Realm V `Gieo Quẻ 3 Xu` default with 3-line plain Vietnamese summary & zero fake `1995-01-01` Bát Tự.

### Task 4: Test/Audit Contract Sync, Local Gate Verification, Vercel Preview + Real Galaxy A03s Sign-off & Atomic Merge
- **Files:** `apps/web/tests/e2e/tiers/_helpers.mjs`, `ops/continuous-ux/audit-live.mjs`, `ops/continuous-ux/audit-3d-sanctuary.mjs`, `apps/web/tests/spatial-overhaul.test.tsx`
- **Deliverable:** Updated font/bundle (`280,000 B`) & `Box3` `0.0%` occlusion gates, green `validate:data`, `build`, `typecheck`, `test`, `test:e2e`, `audit:live`, `audit-3d-sanctuary`, verified Vercel Preview URL on physical Samsung Galaxy A03s (`R9PT609NVNT`), atomic squash-merge to `main`, and live production sign-off.
