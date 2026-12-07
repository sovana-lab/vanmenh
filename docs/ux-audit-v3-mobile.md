# Vận Mệnh v3 — Mobile-First Visual UX Audit & Redesign Targets

- **Branch:** `feat/mobile-first-ux-v3` (clean from `origin/main` @ `f3d9579`)
- **Audit Date:** 2026-12-07
- **Audited Artifacts:**
  - Reusable capture script: `/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/c9168542-a1cb-4297-b689-e39e542c562f/scratch/ux-v3/capture.mjs`
  - Baseline metrics (`--phase before`): `/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/c9168542-a1cb-4297-b689-e39e542c562f/scratch/ux-v3/before/metrics.json`
  - Baseline screenshots (`before/*.png`): 16 captures across `375×812` (mobile) and `1440×900` (desktop), in both `hoang-giay` (light) and `son-mai` (dark).

---

## 1. Mobile UX Benchmark Findings

To ground the v3 mobile-first redesign in proven astrology and Tử Vi interfaces, we benchmarked **WenMo (文墨天机)**, **Tử Vi Cổ Học (`tuvi.cohoc.net` / `tuvi.vn`)**, **Co-Star**, and **The Pattern** across two core mobile requirements:

### (a) Full 12-Palace 4×4 Chart Display on 375px Phones (`0px` Scroll + Tap-to-Inspect Bottom Sheet)

1. **WenMo (文墨天机) — Industry Benchmark for Mobile Tử Vi Layout:**
   - **Full 4×4 Grid Without Horizontal Scroll:** Even on narrow smartphone screens (`~375px`), WenMo renders all 12 outer palaces around the central 2×2 Thiên Bàn in one unified 4×4 grid (`0px` horizontal overflow), letting practitioners visually read *Tam Hợp* triangles, *Xung Chiếu* oppositions, and *Giáp Cung* flanking pairs at a single glance.
   - **Tap-to-Inspect & Unclipped Aspect Geometry:** Tapping any palace immediately draws *Tam Phương Tứ Chính* sightlines (`三方四正`) and *Phi Cung Tứ Hóa* arcs (`飞宫四化`) across the chart without clipping behind the center plaque, while keeping detailed star commentary in an on-demand drawer/panel.
   - **Strict School Separation (No "Lẩu Phái"):** WenMo separates *Tam Hợp* (`三合盘`), *Phi Tinh* (`飞星盘`), and *Tứ Hóa* (`四化盘`) into clean, mutually exclusive chart presets instead of piling *ĐV.Mệnh*, *ĐV.Tứ Hóa*, *LN.Tứ Hóa*, and *Tự Hóa* badges onto the default natal chart.
   - **Compact Time-Period Switching:** *Đại Vận* / *Lưu Niên* / *Lưu Nguyệt* selectors sit cleanly in a slim bar/sheet rather than pushing the 4×4 grid off-screen under multi-row scrubbers.
2. **Tử Vi Cổ Học (`tuvi.cohoc.net` / `tuvi.vn`) — Vietnamese Practitioner Expectations:**
   - Vietnamese readers expect the canonical 4×4 **Địa Bàn** ring (`Tỵ–Ngọ–Mùi–Thân` along top, `Hợi–Tý–Sửu–Dần` along bottom), clear `Mệnh` / `Thân` highlights, `Tuần` / `Triệt` border straddles, and consistent **Ngũ Hành** color coding across stars (including borrowed *Vô Chính Diệu* stars) with a quick-reference legend.
   - Replacing the 4×4 grid with a vertical card deck (`MobilePalaceDeck`) breaks spatial pattern recognition and hides 8 of 12 palaces behind an expansion fold.
   - Accurate terminology matters: the 12-palace grid ring is the **Địa Bàn** (*Bản đồ 12 cung*), whereas the central 2×2 biographical summary plaque is the **Thiên Bàn**.

### (b) Progressive Disclosure & Minimal First-Screen Chrome

1. **Co-Star — Minimal First-Screen Chrome & Scannable Structure:**
   - Leads immediately with core action/placements in a clean high-contrast layout; avoids stacking multi-row navigation bars, promo banners, and redundant utility buttons above the primary task.
   - Uses crisp visual hierarchy so mobile users reach their primary chart/input within the first viewport (`375×812`) with minimal scroll friction.
2. **The Pattern — Calm Progressive Disclosure:**
   - Surfaces plain-language conclusions first and tucks deep mechanics, cycle toggles, and configuration controls behind focused sheets/accordions ("Go Deeper") instead of dumping all controls inline above the primary canvas.
3. **Design Implications for Vận Mệnh v3:**
   - **Step 1 Landing (`375×812`):** Compact the mobile header (`<= 56px` single row) and trim the oversized hero banner (`311px`) so the birth date/time/location fields and primary CTA sit cleanly in the first fold. Add progressive, tap-to-open tooltips/pills for Vietnamese lunar festivals (e.g., *Tết Nguyên Đán* `19/02/1996`), *Tiết Khí*, and VN (`UTC+7`) vs CN (`UTC+8`) lunar divergence (`16/04/1985`).
   - **Tab 2 (`Lá Số 12 Cung`):** Make the **full 4×4 12-palace grid the default on `375px` mobile** (`0px` horizontal scroll, fitting within 1 `375×812` viewport), reduce toolbar chrome above `.laso-grid` to `<= 2` rows via a compact **`Tùy chỉnh` (Customize)** drawer/sheet for overlays (*Đại Vận*, *Lưu Niên*, *So sánh phái*, *Zoom*), and open palace details in a **mobile bottom-sheet drawer** on tap.

---

## 2. Quantitative BEFORE Audit (`--phase before`)

Measured live against production build served by `apps/web/scripts/serve-e2e.mjs --port 4175` via headless Chromium (`/usr/bin/google-chrome`) and `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`).

### 2.1 Bundle & Automated Gate Baseline

| Metric | Measured BEFORE | Notes |
|---|---|---|
| `entryBundleBytes` | **`218,664` bytes** (`index-L4LvqpXE.js`) | `< 280,000` bytes ceiling (`61,336` bytes headroom) |
| `entryCssBytes` | **`92,355` bytes** (`index-BIMvomeK.css`) | Single compiled CSS bundle |
| `mapFileCount` | **`0`** | Zero `.map` files in `apps/web/dist` |
| `axeCriticalSerious` | **`0`** (`0` violations across 16 screens) | Tested across `home`, `overview`, `chart`, `chart-sightlines` × 2 viewports × 2 themes |
| `smallTapTargets` (`< 43.5px`) | **`0`** | All visible controls already satisfy `>= 44px` minimum target |
| `documentOverflowPx` | **`0px`** | Root document does not overflow `375px` or `1440px` |

### 2.2 Screen & Chart Geometry Metrics (`metrics.json`)

| Area / Metric | Mobile (`375×812`) BEFORE | Desktop (`1440×900`) BEFORE |
|---|---|---|
| **Home Step 1 Header Height** | `105px` (2 wrapped rows; 5 icon buttons on row 2) | `54px` (1 row) |
| **Home Step 1 Hero Banner Height** | `311px` (pushes form down) | `55px` |
| **Home Step 1 Date Input (`#vm-day`) Top** | `860px` (**below 812px fold!**) | `396px` (above fold) |
| **Home Step 1 Primary CTA Bottom** | `1574px` (**2 screens below fold!**) | `829px` (above fold) |
| **Chart Default Mobile View** | **`MobilePalaceDeck`** (`defaultGridVisible: false`, `defaultDeckVisible: true`) | 4×4 Grid (`defaultGridVisible: true`) |
| **Toolbar Rows Above `.laso-grid`** *(header-excluded / total)* | **`19` / `21` visual rows** (`1,252px` / `1,357px` above grid) | **`9` / `10` visual rows** (`638px` / `692px` above grid) |
| **`.laso-grid` Bounding Box (`scrollY=0`)** | `720 × 1309px` (`top: 1357px`, `bottom: 2666px`) | `1208 × 1212px` (`top: 692px`, `bottom: 1904px`) |
| **Fits Full 4×4 in 1 Viewport** | **`false`** (hidden by default; when toggled, 1.61× viewport height & starts at `y=1357`) | **`false`** (only top ~208px visible at bottom of `1440×900`) |
| **`.laso-sheet-wrap` Horizontal Overflow** | **`527px`** (`min-width: 720px` inside wrap on `375px`) | `0px` |
| **Sightline vs `.laso-center` Z-Order** | `.laso-center` `z-index: 4` > SVG `z-index: 3` (**obscures sightlines: `true`**) | `.laso-center` `z-index: 4` > SVG `z-index: 3` (**obscures sightlines: `true`**) |
| **Default Overlay Badges (`ĐV.` / `L.` / `LN.`)** | **`32` tokens on `.laso-grid`** (`12` ĐV role + `4` ĐV Tứ Hóa + `12` LN role + `4` L. Tứ Hóa); `5` on initial 4 Deck cards | **`32` tokens on `.laso-grid`** (`12` ĐV role + `4` ĐV Tứ Hóa + `12` LN role + `4` L. Tứ Hóa) |

---

## 3. Verified Code & Screenshot Defect Findings

1. **Mobile Chart Hidden Behind `MobilePalaceDeck` + 527px Overflowing 4×4 Fallback:**
   - **Code:** [PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L210) initializes `mobileBoardMode` to `'cards'`, rendering [MobilePalaceDeck.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/MobilePalaceDeck.tsx) (4 cards visible, 8 hidden) while [theme.css](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/styles/theme.css#L3947-L3957) hides `.laso-sheet-wrap:not(.vm-force-grid-mobile)` and forces `.laso-grid { min-width: 720px }`.
   - **Screenshot evidence (`chart-375-hoang-giay.png`, `chart-sightlines-375-hoang-giay.png`):** On `375×812`, zero chart cells appear in the first viewport; switching to `Bảng 4×4 truyền thống` clips columns 2–4 off-screen (`527px` horizontal scroll overflow inside `.laso-sheet-wrap`).

2. **Massive Chrome Stack Above `.laso-grid` (`19` Header-Excluded Visual Rows on Mobile, `9` on Desktop):**
   - **Code:** [App.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/App.tsx#L600-L1050), [PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L678-L835), [DaiVanTimelineScrubber.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/DaiVanTimelineScrubber.tsx#L53-L195).
   - **Screenshot evidence (`chart-375-hoang-giay.png`, `chart-1440-hoang-giay.png`):** Above the chart grid sit: sticky header (`105px` mobile), profile bar (`Sửa`/`Mới`), tab bar, instruction + `Lưu ảnh lá số` / `Chia sẻ` card, 3 school pills, `So sánh Nam / Bắc Phái` button, `Hai phái đọc giống nhau` badge, `Lưu Niên` selector, full `DaiVanTimelineScrubber` (`Lộ trình 100 năm`, 2 toggle buttons, 10-pill horizontal strip, transition caption, 4 Tứ Hóa chips), and the mobile mode switch. On `375px`, this consumes `1,357px` vertically before `.laso-grid` starts.

3. **`.laso-center` `z-index: 4` Breaks Tam Phương Tứ Chính Sightlines:**
   - **Code:** [theme.css](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/styles/theme.css#L1654-L1667) sets `z-index: 4` and opaque `background: var(--bg-canvas)` on `.laso-center`, while [PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L866-L878) places `<svg viewBox="0 0 400 400">` at `zIndex: 3`.
   - **Screenshot evidence (`chart-sightlines-375-*.png`, `chart-sightlines-1440-*.png`):** Selecting *Mệnh (Tỵ)* draws the *Xung Chiếu* dashed gold line toward *Hợi* and *Tam Hợp* legs/chord toward *Dậu* and *Sửu*, but all lines crossing the central 2×2 Thiên Bàn disappear behind `.laso-center`, leaving disconnected stubs at the inner seams.

4. **"Lẩu Phái" Default Overlay Overload (`32` Overlay Tokens + Cross-School `Tự Hóa`):**
   - **Code:** [PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L212-L213) defaults `showDvMenhOverlay = true` and `showDvSihuaOverlay = true`, while lines `288-301`, `364-368`, `516-617` also unconditionally render `L.Lộc/Quyền/Khoa/Kỵ`, `LN.*` relative palace names, `LN 2026`, `ĐH 55–64t`, `Lưu ...` dynamic stars, AND `selfTransforms` (`Tự Lộc`, etc. — a Bắc Phái Phi Tinh concept!) inside default `Nam Phái (VN)` mode.
   - **Screenshot evidence (`chart-sightlines-1440-*.png`):** Nearly every palace footer is packed with 2–4 competing temporal/school pills (`ĐV.Lộc`, `ĐV.Tật`, `LN.Huynh`, `Tự Lộc`, `L.Quyền`, `ĐH 55–64t`, `L.Khoa`, `ĐV.Mệnh`, `LN.Quan`), drowning out natal structure.

5. **Weak / Incomplete Ngũ Hành Star Colors & Missing Color Legend:**
   - **Code:**
     - [PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L457-L467): `borrowedMajorStars` on *Vô Chính Diệu* palaces (`Mượn: Thái Dương, Thái Âm`) render in plain `var(--ink-secondary)` instead of `elem-${st.elementVi}`.
     - [PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L583-L591) & [#L618-L633](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L618-L633): `luuDongTinh`, `thaiTueLabel`, and `trangSinhLabel` have no Ngũ Hành element coloring.
     - [MobilePalaceDeck.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/MobilePalaceDeck.tsx#L116-L137): minor stars (`catStars`, `satStars`) render as plain uncolored text strings.
     - [theme.css](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/styles/theme.css#L98-L107) & [#L183-L192](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/styles/theme.css#L183-L192): `--elem-kim` (`#454D5B` in `hoang-giay`, `#E0E6F0` in `son-mai`) is nearly indistinguishable from regular text ink (`#443C34` / `#F5EDE0`), and `--elem-tho` (`#7A5412`) reads close to muted brown ink.
     - There is **no Ngũ Hành legend** (`Kim · Mộc · Thủy · Hỏa · Thổ`) anywhere on the chart view.
   - **Screenshot evidence (`chart-sightlines-1440-son-mai.png`, `chart-sightlines-1440-hoang-giay.png`):** `Thất Sát (Miếu)`, `Kình Dương`, `Bạch Hổ`, `Hoa Cái`, and `Mượn: ...` appear indistinguishable from uncolored neutral text.

6. **Mislabeling (`MonthlyTransitTimeline.tsx:311`) & Legacy Jargon Strings:**
   - [MonthlyTransitTimeline.tsx:311](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/MonthlyTransitTimeline.tsx#L311): `Soi cung {palace.palaceName} trên Thiên Bàn` — **mislabels Địa Bàn (the 12 outer Earthly-Branch palaces) as Thiên Bàn** (which is only the center plaque).
   - Legacy insider jargon `"Định bàn"` / `"Định Bàn"` remains visible in default UI:
     - [ExpertOverviewTab.tsx:354](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/expert/ExpertOverviewTab.tsx#L354): `Kiểm tra lại giờ sinh (Định bàn)`
     - [ExtendedToolsTab.tsx:101](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/expert/ExtendedToolsTab.tsx#L101): `Khảo Giờ Sinh (Định Bàn)`
     - [ExtendedToolsTab.tsx:155](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/expert/ExtendedToolsTab.tsx#L155): `Khảo Giờ Sinh (Định Bàn Bayes {bundle.totalQuestionsLoaded || 96} Câu)`
     - [AgentsGuidePage.tsx:402](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/AgentsGuidePage.tsx#L402): `Định Bàn 96 câu`
   - Mobile Step 1 landing copy/hero height (`311px` hero + `105px` header) pushes the date entry below the `812px` fold (`#vm-day` at `y = 860px`, primary CTA bottom at `y = 1574px`), and calendar selection lacks interactive Vietnamese lunar festival / *Tiết Khí* / VN–CN divergence tooltips.

---

## 4. Redesign Targets Matrix (`BEFORE` → `ITERATION 1` → `ITERATION 2`)

| Dimension / Metric | BEFORE (`--phase before`) | ITERATION 1 (`--phase iter1`) | ITERATION 2 (`--phase iter2`) | Status |
|---|---|---|---|---|
| **Mobile Default Chart View (`375×812`)** | `MobilePalaceDeck` (`cards`), `.laso-grid` hidden (`display: none`) | **Full 4×4 12-Palace Grid** (`defaultGridVisible: true`, `defaultDeckVisible: false`) | **Full 4×4 12-Palace Grid** (`defaultGridVisible: true`, `defaultDeckVisible: false`) | PASS |
| **Full 4×4 Fits in 1 Viewport (`375×812`)** | `false` (`top: 1357px`, `height: 1309px`, `bottom: 2666px`) | **`true`** (`top: 197px`, `height: 482px`, `bottom: 679px <= 812px`) | **`true`** (`top: 197px`, `height: 482px`, `bottom: 679px <= 812px`) | PASS |
| **Toolbar Rows Above `.laso-grid` (Mobile `375` / Desktop `1440`)** | `19` / `9` header-excluded rows (`21` / `10` total; `1,252px` / `638px`) | **`2` / `2` header-excluded rows** (`3` / `3` total; `144px` / `150px`) | **`2` / `2` header-excluded rows** (`3` / `3` total; `144px` / `150px`) | PASS |
| **Horizontal Overflow (Document / `.laso-sheet-wrap`)** | Document `0px` / Wrap **`527px`** (`min-width: 720px`) | **`0px` / `0px`** (`375×812` & `1440×900`) | **`0px` / `0px`** (`375×812` & `1440×900`) | PASS |
| **Tam Phương Tứ Chính Sightline vs `.laso-center` Z-Order** | `.laso-center` `z-index: 4` > SVG `z-index: 3` (clips lines) | `centerObscuresSightlines: false` — **but** `pathLength` + `non-scaling-stroke` clipped lines at ~85% (`375px`) / gapped (`1440px`), and `<circle>` stretched | **Unbroken strokes** (`opacity`-only `<m.path>`), true circular `.laso-vertex-anchors` (`8px`/`6px`), `activeBranch` defaults cleanly on initial mount | PASS |
| **Default Overlay Badges (`ĐV.` / `L.` / `LN.`) on `.laso-grid`** | **`32` badges** (`lẩu phái` mix + cross-school `Tự Hóa`) | **`0` overlay clutter by default** (`totalOnGrid: 0`; opt-in via `Tùy chỉnh ▾`) | **`0` overlay clutter by default** (`totalOnGrid: 0`; active `Tùy chỉnh ▾` pill highlighted in `--astral-gold-soft`) | PASS |
| **Bắc Phái Phi Tinh Mode (`phitinh-375`)** | Static `Tự Hóa` badges mixed into all schools | School-isolated (`Lai Nhân Cung`, `Tự Hóa`, `Tả/Hữu/Xương/Khúc`), no flight arrows yet | **Pixel-accurate `<svg data-testid="laso-phi-tinh-arrows">` curved incoming/outgoing/self `Hóa Lộc`/`Hóa Kỵ` arcs + arrowheads** | PASS |
| **Ngũ Hành Star Colors & Legend** | Weak `--elem-kim` (`#454D5B`), uncolored `borrowedMajorStars` / `luuDongTinh` / footer stars, `0` legend | High-contrast 5-element tokens across major, borrowed, minor & transit stars + `[data-testid="ngu-hanh-legend"]` | Same + **`margin-top: 6px` & `12px` bottom wrap padding** so `TRIỆT` bridge pill clears legend cleanly | PASS |
| **Step 1 Mobile Landing Fold (`375×812`)** | Header `105px` + Hero `311px`; `#vm-day` at `y=860px` (`dayInputAboveFold: false`), CTA bottom `1574px` | Header **`53px`** + Hero **`189px`**; `#vm-day` at **`y=683px`** (`dayInputAboveFold: true`) + Issue #5 festival / *Tiết Khí* / VN–CN tooltips | Header **`53px`** + Hero **`189px`**; `#vm-day` at **`y=683px`** (`dayInputAboveFold: true`); `home-tet-1996` & `home-vncn-1985` tooltips verified | PASS |
| **Terminology, Jargon & Footer/Public Hygiene** | `MonthlyTransitTimeline.tsx:311` mislabeled `Địa Bàn` as `Thiên Bàn`; `Định bàn` leaked in 4 places | Fixed `Địa Bàn` across `MonthlyTransitTimeline`, `MobilePalaceDeck`, `SelectedPalaceDrawer`; plain `Khảo giờ sinh`; 44px `Góp ý / Báo lỗi`; zero `Pure MIT`/`3D` in `public/*` | Added native `36×4px` drag handles on mobile `.vm-palace-drawer` & `.vm-customize-sheet`; `Mệnh [THÂN] 5` header spacing polished | PASS |
| **WCAG 2.1 AA (`@axe-core/playwright`)** | `0` critical/serious (`16` screens) | **`0` critical/serious** (`19` screens incl. drawer, customize, Phi Tinh) | **`0` critical/serious** (`19` screens incl. drawer, customize, Phi Tinh) | PASS |
| **Touch Target Floor (`>= 44×44px`)** | `0` `< 43.5px` controls | **`0` `< 43.5px` controls** | **`0` `< 43.5px` controls** | PASS |
| **Bundle Budget (`index-*.js` / `.map`)** | `218,664` B (`index-L4LvqpXE.js`) / `0` `.map` | **`178,471` B** (`index-Bws0u6wG.js`) / `0` `.map` | **`178,471` B** (`index-9S8rAVK3.js`, **`-40,193` B / `-18.4%`**) / `0` `.map` | PASS |

---

## 5. Iteration 1 → Iteration 2 Visual Critique & Resolution Log

- **Audited Artifacts:**
  - Iteration 1 (`--phase iter1`): `/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/c9168542-a1cb-4297-b689-e39e542c562f/scratch/ux-v3/iter1/metrics.json` (21 PNGs)
  - Iteration 2 (`--phase iter2`): `/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/c9168542-a1cb-4297-b689-e39e542c562f/scratch/ux-v3/iter2/metrics.json` (21 PNGs)

1. **Broken Geodesic Sightlines (`pathLength` + `non-scaling-stroke`) & Stretched Vertex `<circle>`s (`iter1` → FIXED in `iter2`):**
   - *Iter 1 finding:* `chart-sightlines-375-*.png` truncated lines at ~85%, `chart-sightlines-1440-*.png` left large center dash gaps because `m.path` `pathLength` used SVG `0..400` user units under `vectorEffect="non-scaling-stroke"`, and `<circle>` vertices stretched into wide ovals over `Lưu Hà`.
   - *Iter 2 fix ([PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L1452-L1543)):* Switched `<m.path>` animation to `opacity`-only (`viewBox="0 0 400 400"` with 4 paths intact), defaulted `activeBranch = selectedBranch ?? internalBranch`, and moved vertex dots to `.laso-vertex-anchors` (`8px`/`6px` circular CSS `<span>` anchors). Verified clean end-to-end strokes across `375×812` & `1440×900` in both `hoang-giay` and `son-mai`.
2. **Bắc Phái Phi Tinh Directional Flight Arrows (`iter1` → FIXED in `iter2`):**
   - *Iter 1 finding:* `phitinh-375-hoang-giay.png` isolated `Lai Nhân Cung` and `Tự Hóa` badges but lacked directional flight arcs.
   - *Iter 2 fix ([PalaceEditorialSheet.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/components/PalaceEditorialSheet.tsx#L1547-L1605)):* Added `ResizeObserver`-measured `<svg data-testid="laso-phi-tinh-arrows">` with curved incoming/outgoing/self `Hóa Lộc` (`--elem-moc`) & `Hóa Kỵ` (`--vermilion-anchor`) arcs and non-distorted arrowheads (`#vm-phi-arrow-loc`, `#vm-phi-arrow-ky`), verified live in `iter2/phitinh-375-hoang-giay.png`.
3. **Active Button Contrast in `Tùy chỉnh ▾` & Mobile Sheet Polish (`iter1` → FIXED in `iter2`):**
   - *Iter 1 finding:* `customize-mobile-hoang-giay.png` showed weak contrast between active `.vm-btn-ink` (`#FFFFFF`) and inactive `.vm-btn` (`#FFFDF9`), and `TRIỆT` bridge pill sat within ~1px of `.vm-ngu-hanh-legend`.
   - *Iter 2 fix ([theme.css](file:///home/antigravity/sovana-lab/vanmenh/apps/web/src/styles/theme.css#L5240-L5377)):* Styled `.vm-customize-sheet .vm-btn-ink` / `[aria-pressed="true"]` with `--astral-gold-soft` fill + `--astral-gold` border + bold ink, added `36×4px` mobile bottom-sheet drag handles (`::before`), added `margin-top: 6px` on `.vm-ngu-hanh-legend` + `12px` bottom padding on `.laso-sheet-wrap`, and refined `Mệnh [THÂN] 5` badge spacing.

---

## 6. Verification Gate Summary (Post-Iteration 2)

- **TypeScript (`pnpm run typecheck`):** `0` errors across `tsconfig.api.json` & `@vanmenh/web`.
- **KB & Rectification Bank (`pnpm run validate:data`):** `1,683` calibrated KB rules + `96` age-stratified rectification questions (`0` Địa Chi leaks) validated.
- **Unit, Differential & Server Suites (`pnpm test`):**
  - `@vanmenh/web`: `16/16` test files (`96/96` tests) passing, including [ux-v3-mobile.test.tsx](file:///home/antigravity/sovana-lab/vanmenh/apps/web/tests/ux-v3-mobile.test.tsx).
  - Differential (`vitest.differential.config.ts`): `2/2` files (`7` passed, `3` live-parity skipped).
  - Server (`vitest.server.config.ts`): `10/10` files (`68` passed, `1` skipped).
- **Production Bundle & Security (`pnpm run build` + `assertBuiltBundleSecurity()`):** `55` dist files, `index-9S8rAVK3.js` = `178,471` bytes (`< 280,000` B budget), `0` `.map` files, `0` Three.js/WebGL or KB leaks.
- **Playwright E2E (`vanmenh.e2e.mjs --v2` & `acceptance-ux.e2e.mjs`):**
  - Core Desktop (`1440×900`) + Mobile (`375×812`) + `prefers-reduced-motion` + 10-route API security/rate-limit gate + `15/15` V2 specs (`V2-M1`..`V2-M6`): **PASS**.
  - Tiered Acceptance Suite (`acceptance-ux.e2e.mjs`): **71/71 PASS** (`T1: 28/28`, `T2: 27/27`, `T3: 9/9`, `T4: 7/7`; `R1: 16/16`, `R2: 18/18`, `R3: 17/17`, `R4: 18/18`, `R5: 23/23`).

