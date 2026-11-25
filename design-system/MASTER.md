# DESIGN SYSTEM MASTER — VẬN MỆNH

> **North Star:** *Đường Vân Thời Gian & Bản Đồ Khắc Đồng Đông Á* — 19th-century Huế woodblock archival prints on warm Dó paper crossed with Swiss astronomical cartography.
> **Design Principles:** Clean archival paper surfaces, crisp hairline borders, inline geometric SVG iconography, single-elevation bookplate cards, semantic CSS custom properties, and plain-language Vietnamese in default reader views.

---

## 1. Semantic Color Tokens (WCAG AA Verified >= 4.5:1)

| Token | Hex / Value | Role | Verified Contrast |
|---|---|---|---|
| `--bg-canvas` | `#F3F2F0` | Primary mineral Dó archival stone page ground | Base canvas |
| `--bg-surface` | `#FCFBF8` | Elevated bookplate sheet / active section | Base surface |
| `--bg-recessed` | `#EDE8DD` | Pressed paper well / table stripe / track | Base recessed |
| `--bg-elevated` | `#FFFFFF` | Floating popover / autocomplete list | Base popover |
| `--ink-deep` | `#15181E` | Sumi charcoal primary headings & body | `17.18:1` on surface / `16.04:1` on canvas |
| `--ink-secondary` | `#3F4652` | Supporting editorial paragraphs & labels | `9.19:1` on surface / `8.58:1` on canvas |
| `--ink-muted` | `#5C6470` | Captions, timestamps, axis metadata (hard floor) | `5.78:1` on surface / `5.40:1` on canvas / `4.89:1` on recessed |
| `--border-fine` | `#DED7C8` | `1px` architectural hairline divider | Structural |
| `--border-strong` | `#BFB5A2` | Card perimeter & form input border | Structural |
| `--ink-frame` | `#1E232B` | Traditional 4x4 chart outer plate border | Structural |
| `--vermilion-anchor` | `#C83219` | Cinnabar Seal — Primary CTA, Mệnh anchor, focus ring | `5.35:1` w/ `#FFFFFF`; `5.17:1` on surface |
| `--vermilion-ink` | `#A62813` | Hover CTA & Vermilion badge text on soft/recessed | `7.16:1` w/ `#FFFFFF`; `6.92:1` on surface; `5.86:1` on recessed |
| `--vermilion-soft` | `rgba(200, 50, 25, 0.08)` | Active selection wash & moving-line highlight | — |
| `--vermilion-border` | `rgba(200, 50, 25, 0.34)` | Selected frame hairline | — |
| `--astral-gold` | `#B68F22` | SVG brass sightlines & degree ticks ONLY (non-text) | Graphic accent |
| `--astral-gold-ink` | `#75590C` | Brass callout text & dual-silo badge ink | `6.36:1` on surface / `5.39:1` on recessed |
| `--astral-gold-soft` | `rgba(182, 143, 34, 0.12)` | Dual-silo notice tint | — |
| `--astral-gold-border` | `rgba(182, 143, 34, 0.42)` | Dual-silo notice hairline | — |

### Ngũ Hành (Five Elements — Ink-Toned, >= 4.5:1 Everywhere)
| Element | Ink Token | Surface Pill Token | Contrast (Ink / Surface / Pill) |
|---|---|---|---|
| Kim | `--elem-kim: #5A6270` | `--elem-kim-bg: #ECEEF1` | `5.94:1` / `5.29:1` |
| Mộc | `--elem-moc: #1F6A4A` | `--elem-moc-bg: #E6F3EC` | `6.30:1` / `5.72:1` |
| Thủy | `--elem-thuy: #1B4D7E` | `--elem-thuy-bg: #E7F0F8` | `8.42:1` / `7.56:1` |
| Hỏa | `--elem-hoa: #B82D18` | `--elem-hoa-bg: #FBEAE7` | `5.92:1` / `5.26:1` |
| Thổ | `--elem-tho: #825B11` | `--elem-tho-bg: #F9F0DC` | `5.51:1` / `5.03:1` |

---

## 2. Typography & Vietnamese Diacritic Rules
- **Display & Section Headings (`--font-display`):** `'Newsreader', Georgia, serif` — **always roman** (never oversized italic serif hero), `letter-spacing: -0.015em`, `text-wrap: balance`.
- **Body & Interactive UI (`--font-sans`):** `'Be Vietnam Pro', system-ui, sans-serif` — base `16px` (`1rem`), `line-height: 1.65` (prevents collision of stacked diacritics `ấ, ể, ữ, ậ`), `max-width: 68ch` on prose blocks, `text-wrap: pretty`.
- **Coordinates & Tabular Data (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace` with `font-variant-numeric: tabular-nums`.
- **Type Scale Ramp (Zero text `< 12px` in interactive/content UI):**
  - `h1` Page Title: `1.75rem` (`28px`) mobile -> `2.25rem` (`36px`) desktop
  - `h2` Section Title: `1.375rem` (`22px`) -> `1.625rem` (`26px`) (`>= 1.375x` above body)
  - `h3` Subsection Title: `1.125rem` (`18px`)
  - `body`: `1rem` (`16px`), `line-height: 1.65`
  - `ui-sm` (secondary buttons, dense table cells): `0.875rem` (`14px`)
  - `meta` (timestamps, coordinates, badges, palace footers): `0.75rem` (`12px`) — **hard floor `12px`** (never `0.56rem`-`0.68rem`).
- **Offline Font Loading:** Bundle `@fontsource/newsreader`, `@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono` locally; embed base64 `@font-face` (`vietnamese` + `latin`) into `RetinaPosterModal` SVG markup so `3200x2400` PNG export works 100% offline.

---

## 3. Spacing, Radii, Elevation & Layout Rhythm
- **4px / 8px Spacing Scale:** `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`, `--space-12: 48px`, `--space-16: 64px`.
- **Radii Scale (Strict 3-Step Bookplate):** `--radius-xs: 3px` (badges/pills), `--radius-sm: 6px` (buttons/inputs/grid), `--radius-md: 8px` (cards/drawers/modals). Never `>= 14px` or `rounded-2xl` soup.
- **Flat Card Discipline:** Maximum **1** elevated `--bg-surface` section (`1px solid var(--border-fine)`). Inner sub-blocks use `border-top: 1px solid var(--border-fine)`, recessed fills (`--bg-recessed`), or whitespace — never nested `.vm-card` inside `.vm-card`.
- **Hairline Callout Framing:** Callouts use full `1px solid` hairline borders + subtle wash or editorial index numbers (`01`, `02`). Context subtitles sit **below** `<h2>`/`<h3>` or inline as a breadcrumb, never as uppercase tracked kickers above headings.
- **Elevation:** Zero drop-shadow on inline cards; floating drawers/modals only use `--shadow-drawer: 0 16px 40px rgba(21, 24, 30, 0.10)`.

---

## 4. Mobile `375px` Zalo WebView & Accessibility Rules
- **Touch Targets:** Every interactive `<button>`, `<select>`, `<input>`, tab, and palace trigger `min-height: 44px` (`min-width: 44px` for icon buttons) with `>= 8px` gap (`gap: 0.5rem`), `touch-action: manipulation`.
- **Zero Horizontal Page Overflow:** `document.documentElement.scrollWidth <= window.innerWidth` at `375x812`.
- **12-Palace Mobile Navigation (`< 768px`):** Dual mode switchable via `layoutId` segmented control:
  1. **Thẻ 12 Cung (Thumb Deck):** Horizontal `scroll-snap-type: x mandatory` with `16px` container inset + explicit **Cung trước / Cung tiếp** `44x44px` buttons (WCAG 2.2 AA non-drag alternative, avoids Zalo edge-back swipe conflict).
  2. **Thiên Bàn Thu Phóng:** Pinch/button-zoomable (`100% / 125% / 150%` tap controls + `overflow: auto`) `4x4` traditional sheet.
- **Sticky Header Compensation:** `scroll-padding-top: 84px` so keyboard focus is never hidden behind `.vm-header`.

---

## 5. Ceremonial Motion Choreography (`motion/react` `LazyMotion` + `domAnimation`)
- Wrap app root in `<LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">...</MotionConfig></LazyMotion>`.
- **GPU-Only Whitelist:** Animate ONLY `transform` (`x`, `y`, `scale`, `rotate`), `opacity`, and SVG `pathLength` / `strokeDashoffset`. Never animate `width`, `height`, `top`, `left`, or `filter: blur()`.
- **4 Signature Motion Moments:**
  1. **Astrolabe Calibration (`TopographicTimeRing`):** One-shot SVG `pathLength` (`0 -> 1`, `650ms`, ease `[0.22, 1, 0.36, 1]`) on contour rings + spring-damped azimuth needle (`{ type: 'spring', stiffness: 180, damping: 26, mass: 0.9 }`) + `tabular-nums` true solar time readout (zero infinite `.cinnabar-halo` pulse).
  2. **Tactile Step & Tab Transitions (`App`, `Step1Calibration`, `MonthlyTransitTimeline`):** Shared `layoutId` active pill (`spring: stiffness 320, damping 30`) + paper reveal (`y: 10 -> 0, opacity: 0 -> 1`, `220ms` enter / `150ms` exit, `[0.22, 1, 0.36, 1]`).
  3. **Interactive Tam Phương Tứ Chính Sightlines (`PalaceEditorialSheet` + `SelectedPalaceDrawer`):** Selecting any of the 12 palaces animates thin SVG `<motion.line>` / `<motion.polygon>` (`pathLength: 0 -> 1`, `280ms`) across the central courtyard connecting `selectedBranch` -> `+4`, `+8` (*Tam Hợp*) and `+6` (*Xung Chiếu*), while sliding open `SelectedPalaceDrawer` (`x: 24 -> 0` desktop / `y: 24 -> 0` mobile sheet).
  4. **Bayesian Seal Lock (`Step2Rectification`):** Smooth posterior bar redistribution via `scaleX` (`transformOrigin: 'left'`, NOT `width`), culminating in a crisp Vermilion Seal impression (`scale: 1.08 -> 1.0`, `opacity: 0 -> 1`, `240ms`, `[0.22, 1, 0.36, 1]`) when `LOCKED` or `HOSPITAL_VERIFIED`.

---

## 6. Privacy-First `#hash` Sharing & Scholarly X-Ray Isolation
- **Default Reader View:** Plain, humane Vietnamese (`ExecutiveSummaryCard` 60s summary + `MonthlyTransitTimeline` + 7 domain chapters + `SelectedPalaceDrawer`). Zero `SHA-256`, `Stratum`, `DAG`, `Axiom Silo`, `Church-Rosser`, `Entropy bits`, or `bps`.
- **Opt-In Scholarly X-Ray Drawer:** Explicit toggle button *"Kiểm chứng Học thuật & Cổ thư gốc"* opens classical citations (`hanziOriginal`, `hanViet`, `literalMeaningVi`, `rarityPct`), astronomical formulas, and `SHA-256` hashes inside an opt-in inspection drawer.
- **`#hash` Fragment URLs:** Encode shareable profile state in `window.location.hash` (`#p=...` / query-equivalent params inside hash) with optional checkbox **"Ẩn họ tên thật khi chia sẻ"** (`mask=1` -> replaces `fullName` with `"Ẩn danh"` in shared hash while preserving local display).
