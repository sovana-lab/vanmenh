# DESIGN.md — Vận Mệnh Spatial & Visual System (v2.0)

## Aesthetic North Star: "Tĩnh Thất Quan Tượng & Sắc Phong Đại Việt" (Sacred Vietnamese Lacquer, Ngọc Lũ Bronze & Candlelit Scroll)
Inspired by **Đình Bát Phong – Khâm Thiên Giám Huế**, **Am Bạch Vân (Trạng Trình Nguyễn Bỉnh Khiêm)**, and **5 Vietnamese National Treasures** (*Sao 14 cánh Trống đồng Ngọc Lũ, Kim Sách triều Nguyễn, Ấn Sắc Mệnh Chi Bảo, Đồng xu Cảnh Hưng Thông Bảo, Sắc phong Hoàng Giấy Nghĩa Đô*), executed with the atmospheric spatial craft of *Where Winds Meet* and *Black Myth: Wukong*.

## Typography & Effortless Readability
- **Ceremonial Display & Verdicts:** `'Newsreader'` paired with `'Be Vietnam Pro'` (`20px–28px`, tight tracking `-0.015em`, clean Vietnamese diacritics).
- **Sacred Scroll Body Copy (`.vm-sac-phong-prose`):** `'Be Vietnam Pro'`, **`18px` (`1.125rem`)**, **`line-height: 1.8`**, strict measure **`max-width: 60ch`** — engineered for zero eye-strain on stacked Vietnamese diacritics (`ấ, ể, ữ, ậ`), zero `<strong>` spam inside paragraphs.
- **Astronomical Coordinates & Tabular Figures:** `'JetBrains Mono'`, `font-variant-numeric: tabular-nums`, minimum `12px` (`0.75rem`).
- **Lazy Classical CJK / Hanzi Font Strategy (`@fontsource-variable/chiron-sung-hk`):** The ~884 KiB (`905 kB`) 6-file `Chiron Sung HK Variable` WOFF2 set is decoupled from eager critical CSS (`apps/web/src/styles/fonts.css`) into a lazy-loaded stylesheet (`apps/web/src/styles/chiron-cjk.css`) injected on demand via `ensureClassicalCjkFont()` (`apps/web/src/lib/loadClassicalCjkFont.ts`) only when Calligraphy font mode, Hán-Việt Glossary, Scholarly X-Ray, Retina Poster / Story Insight export, or Bát Tự / Chu Dịch views are opened. `apps/web/src/lib/posterFontCss.ts` continues to embed inline poster font data lazily on poster export.

## Modular UI Architecture (Phase 3 Component Boundaries)
- **12-Palace Astrolabe (`apps/web/src/components/PalaceEditorialSheet.tsx` + `palace-editorial/`):**
  - `palace-editorial/palaceGeometry.ts` — pure 4×4 branch coordinates, Tuần/Triệt seam bridge anchors, Tam Phương Tứ Chính sightline geometry, and Bắc Phái Phi Tinh flight-arc math.
  - `palace-editorial/PalaceCell.tsx` — single-palace card with keyboard roving navigation, Major/Vô Chính Diệu stars, Cát/Hung auxiliary columns, ĐV/LN overlays, and seam bridges.
  - `palace-editorial/PalaceSightlineOverlay.tsx` — SVG sightlines, circular vertex anchor dots, and Phi Tinh directional arrows.
  - `palace-editorial/CenterThienBan.tsx` — responsive mobile + desktop center 2×2 Thiên Bàn archival plaque.
  - `palace-editorial/ChartCustomizeSheet.tsx` — non-studio compact chart bar and customize dialog/bottom sheet.
- **East Application Shell (`apps/web/src/east/EastApp.tsx` + `east/`):**
  - `east/eastInitialState.ts` — URL/hash/profile bootstrap hydration (`getInitialEastState`, `pad2`).
  - `east/useEastRectification.ts` — Bayesian birth-hour rectification session state & callbacks.
  - `east/useEastBundleAndSync.ts` — chart bundle fetching, `popstate`/hash URL sync, and share/dossier/AI-prompt clipboard exports.
  - `east/EastStudioWorkspace.tsx` — desktop split workspace (resizable chart + `LiveReadingInspector`), onboarding, and mobile views.
  - `east/EastLandingShell.tsx` — sticky East landing/agents header, route switcher, and grounded footer.
  - `east/EastModalsLayer.tsx` — shared lazy modal/drawer layer, `PrintFullDossier`, live AI-prompt toast, and `FeedbackWidget`.
- **Bát Tự & Chu Dịch Lục Hào (`apps/web/src/components/BaziLiuyaoPanel.tsx` + `bazi-liuyao/`):**
  - `bazi-liuyao/baziLiuyaoLabels.ts` — domain label maps and plain-Vietnamese hexagram verdict builder.
  - `bazi-liuyao/BaziStrengthSection.tsx` — Day Master strength bar and collapsible Đắc Lệnh / Đắc Địa / Đắc Thế / Hợp Hóa breakdown.
  - `bazi-liuyao/BaziFourPillarsSection.tsx` — 4 Pillars grid, visual telemetry SVGs, Điều Hậu / Dụng Thần, Can Chi interactions, Đại Vận strip, Thần Sát, and missing-date prompt.
  - `bazi-liuyao/LiuyaoZhouyiClassicCard.tsx` — classical Zhouyi 64 hexagrams & 384 lines card with on-demand Hanzi toggle.
  - `bazi-liuyao/LiuyaoScholarlyLinesTable.tsx` — responsive mobile cards + desktop scholarly 6-line table.
  - `bazi-liuyao/LiuyaoDivinationSection.tsx` — coin-cast ritual, plain verdict, classical card, scholarly table, and lazy journal.

## Dual-Mode Semantic Color Tokens (WCAG AA Verified >= 4.5:1)
- **Default Sanctuary Mode (Sơn Mài Đêm & Ánh Đèn Dầu):**
  - `--bg-abyss: #0B0907` (Deep Ironwood Sanctuary Void)
  - `--bg-canvas: #120E0B` (Dark Sơn Then Lacquer Base)
  - `--bg-surface: #1A1410` (Frosted Cánh Gián Lacquer Sheet)
  - `--bg-recessed: #241C16` (Carved Wood Well)
  - `--bg-elevated: #2B211A` (Elevated Relic Surface)
  - `--ink-deep: #F2E8D5` (Warm Dó Ivory Ink — contrast `13.4:1` on `#1A1410`)
  - `--ink-secondary: #D0C3AC` (Aged Silk Ink — contrast `8.7:1`)
  - `--ink-muted: #A99B84` (Ash Bronze Caption — contrast `5.4:1`, strictly `>= 4.5:1`)
  - `--border-fine: #382C22` · `--border-strong: #594634`
  - `--astral-gold: #D8B365` · `--vermilion-anchor: #C83219`
- **Opt-In Daylight Scroll Mode (`[data-scroll-theme="hoang-giay"]` — Sắc Phong Hoàng Giấy):**
  - `--scroll-bg: #EFE4CE` · `--scroll-ink: #18130F` (`13.6:1`) · `--scroll-secondary: #3E3328` (`8.9:1`).

## Spatial 3D & Multi-Sensory Rules
- **Persistent 3D Sanctuary (`<SacredSanctuaryCanvas />`):** 100% offline/procedural geometries & HiDPI CanvasTextures (`0` external network requests).
- **Camera-Settles-First Law:** 3D camera glides settle before text resolves (`+120ms`); opening a reading scroll dims the 3D background so prose stays razor-sharp.
- **Zero-Latency Foley & Haptics:** Procedural Web Audio API pentatonic chimes, bronze `30°` detent snaps, and woodblock taps (mute-first default) + `navigator.vibrate(10)` micro-haptics.
- **Accessibility Guardrail:** Full support for `prefers-reduced-motion: reduce` and fallback 2D engraved plate when WebGL is unavailable; all interactive targets `>= 44×44px`.
