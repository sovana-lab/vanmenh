# DESIGN.md — Vận Mệnh Visual & Interaction System

## Aesthetic North Star: "Đường Vân Thời Gian & Bản Đồ Khắc Đồng Đông Á" (Archival Paper & Precision Cartography)
Think **19th-century Huế woodblock prints on warm Dó paper** crossed with **Swiss astronomical cartography and Kinfolk editorial typography**. Calm ivory paper surfaces, deep sumi-ink typography, hairline brass/stone grid rules, and a single high-conviction accent: **Cinnabar Vermilion Seal (`Chu Sa`)**.

## Typography
- **Editorial Display & Headings:** `'Newsreader'` or `'Playfair Display'` / `'Cormorant Garamond'` paired with `'Be Vietnam Pro'` (clean Vietnamese diacritics, tight tracking `-0.015em` on large headings, never skipped heading levels).
- **Body Reading Copy:** `'Be Vietnam Pro'`, `16px` (`1rem`), `line-height: 1.65` (generous vertical breathing room for stacked Vietnamese diacritics like `ấ, ể, ữ, ậ`), max measure `68ch`.
- **Astronomical Coordinates & Tabular Figures:** `'JetBrains Mono'`, `font-variant-numeric: tabular-nums`, strictly reserved for coordinates, hours, ages, Can-Chi labels, and X-Ray drawer metrics.

## Semantic Color Tokens (WCAG AA Verified)
- **Surfaces:**
  - `--bg-canvas: #F3F2F0` (Mineral Dó Archival Stone Paper)
  - `--bg-surface: #FCFBF8` (Elevated Bookplate Sheet)
  - `--bg-recessed: #EDE8DD` (Pressed Paper Well)
- **Ink:**
  - `--ink-deep: #15181E` (Sumi Charcoal — contrast `14.8:1` on surface)
  - `--ink-secondary: #3F4652` (Slate Ink — contrast `8.2:1`)
  - `--ink-muted: #5C6470` (Caption Ink — contrast `5.1:1`, strictly `>= 4.5:1`)
- **Lines & Borders:**
  - `--border-fine: #DED7C8` (1px Hairline Divider)
  - `--border-strong: #BFB5A2` (Architectural Frame Rule)
  - `--ink-frame: #1E232B` (Traditional Chart Outer Plate)
- **Semantic Accents & Five Elements (Ink-Toned, Never Neon):**
  - `--vermilion-anchor: #C83219` (Cinnabar Seal — Primary CTA & Mệnh Anchor)
  - `--elem-kim: #5A6270` · `--elem-moc: #1F6A4A` · `--elem-thuy: #1B4D7E` · `--elem-hoa: #B82D18` · `--elem-tho: #8A6214` (all dark-tuned to pass `>= 4.5:1` contrast on `#FCFBF8`!).

## Spacing, Radii & Elevation
- **Spacing Scale:** Strict `4px` base (`4, 8, 12, 16, 24, 32, 48, 64px`).
- **Corner Radii:** Crisp bookplate geometry (`--radius-xs: 3px`, `--radius-sm: 6px`, `--radius-md: 8px`). No `24px` bubble cards; no side-border stripes (`border-left: 3px solid`).
- **Elevation:** Flat architectural borders (`1px solid var(--border-fine)`), subtle shadow only on floating drawers/modals (`0 16px 40px rgba(21, 24, 30, 0.10)`).

## Motion Vocabulary (`motion/react` `LazyMotion`)
- **Ease Out Editorial:** `[0.22, 1, 0.36, 1]` (`220ms` enter, `150ms` exit).
- **Compass Spring:** `{ type: "spring", stiffness: 180, damping: 26, mass: 0.9 }`.
- **Geodesic Sightlines:** Thin SVG `<motion.line>` / `<motion.path>` (`strokeWidth="1.25"`, `strokeDasharray="3 3"`) connecting *Tam Phương Tứ Chính* across the central chart courtyard on palace selection.
- **Reduced Motion:** Instant opacity crossfade (`duration: 0.01`) when `prefers-reduced-motion: reduce` is active.
