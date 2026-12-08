# VẬN MỆNH Studio v5 — Architectural Spec (Ralph-Visual North Star)

> **SCOPE & OWNERSHIP:** Work inside `e:\tuvi-master\vanmenh` (`refactor/studio-v5` → `main` & Vercel production).
> **FORBIDDEN:** Modifying `e:\tuvi-master\sovana` or top-level docs outside `vanmenh`.

## 1. Product Architecture (Dual Surface)
- **`/` — Editorial Storytelling Landing (Giấy Dó & Ấn Chu Sa / Sơn Mài):**
  - Default **Giấy Dó (`hoang-giay`: `#FAF8F4` canvas / `#FFFDF9` surface)** with 1-click **Sơn Mài (`son-mai`: `#12110F` / `#1A1815`)** warm lacquer dark toggle, generous whitespace, and Chiron Sung HK serif typography.
  - Clean 4-row quick-cast birth form + live v5 previews (12-palace astrolabe preview, Split Inspector preview, Hợp Bàn/Trạch Nhật bento, `npx -y sovana-mcp` card).
  - Primary CTA `Lập lá số` (`/app`) + `/app?demo=1` preview route + `/agents` MCP guide.
- **`/app` — Pro Split Studio:**
  - **Desktop (`>= 1024px`):** Collapsible Left Rail (`224px` / `60px` icon rail: saved profiles, `+ Lập mới`, 6 clean workspace views, theme & audio toggle) + **Split View** (Left ~58% interactive 12-Palace Tinh Bàn + single compact toolbar; Right ~42% independently scrollable Live Reading Inspector synced to the selected palace: `Tổng Quan (Bắt Mạch)` · `Cung Đang Chọn` · `6 Chương Sâu` · `Hỏi Chuyên Gia` + Expand-to-Focus reader button).
  - **Mobile (`< 1024px`, audited at `375×812` & `390×844`):** 4-item native Bottom Navigation Bar (`Lá Số`, `Luận Giải`, `Công Cụ`, `Hồ Sơ`) + **Vaul Bottom Sheet** (`vaul`) when tapping any palace + fitted `.is-mobile-overview` 4×4 Tinh Bàn mode.
  - **Onboarding & Edit (`BirthProfileDialog`):** Centered 4-row luxury card (`~520px`) + `Xem thử lá số mẫu trước` when uncast; `+ Hồ sơ mới` / `Sửa` opens in a Radix Dialog (desktop) / Vaul Sheet (mobile) without leaving Studio.
- **`/agents`:** AI Agents / MCP guide unified in Tailwind v4 + shadcn/ui.
- **Backwards Compatibility:** Any legacy link arriving at `/#name=...`, `/?tab=...`, or `/?step=2` MUST auto-route seamlessly into `/app` preserving full state.

## 2. Tech Stack & Design System
- Keep **Vite + React 18 + TS + `sovana-*` (lockstep `0.4.0` → `0.4.1`) + Vercel `/api/*`**.
- Adopt **Tailwind CSS v4 (`@tailwindcss/vite`) + `shadcn/ui` (`@radix-ui/*`, `vaul`, `class-variance-authority`, `clsx`, `tailwind-merge`) + `motion` + `lucide-react`**.
- Retire `apps/web/src/styles/theme.css` (5,700 lines) completely into:
  - `apps/web/src/styles/app.css` (Tailwind v4 + `@theme` semantic tokens)
  - `apps/web/src/styles/print.css` (isolated `@media print` A4 stylesheet)
- **Default Theme — Giấy Dó & Ấn Chu Sa (`[data-theme="hoang-giay"]`):**
  - Canvas `#FAF8F4`, Surface `#FFFDF9`, Recessed `#F3EFE7`, Elevated `#FFFFFF`
  - Sumi Charcoal Ink `#1C1917` / `#4A433B` / `#72685C`, Hairlines `#E6DFD2` / `#CFC5B4`
  - Accents: Ấn Chu Sa Vermilion CTA `#B52B1E` (text `#FFFDF9`, ink `#9E2217`), Antique Brass `#9A7220`, Jade `#1D6644`
  - 5 Elements (WCAG AA/AAA on Giấy Dó): Kim `#475569`, Mộc `#116938`, Thủy `#0D4EA6`, Hỏa `#B91C1C`, Thổ `#8A530B`
- **1-Click Warm Dark Theme — Sơn Mài (`[data-theme="son-mai"]`):**
  - Canvas `#12110F`, Surface `#1A1815`, Recessed `#23201C`, Elevated `#2A2621`
  - Ivory Ink `#F3ECE1` / `#CBC1B3` / `#968B7C`, Hairlines `#2D2924` / `#423B33`
  - Accents: Vermilion `#C93B2B` (ink `#F08070`), Antique Gold `#C9A457` (ink `#E0BE76`), Jade `#6AD49B`
  - 5 Elements (WCAG AA >= 6.5:1): Kim `#DCE3EE`, Mộc `#6CE8A4`, Thủy `#7AC0FA`, Hỏa `#F5897A`, Thổ `#EBC46A`
- **Fonts (self-hosted WOFF2):** Display `'Chiron Sung HK Variable'`, Classical `'LXGW WenKai TC'`, Sans `'Be Vietnam Pro'`, Code `'JetBrains Mono'`.

## 3. Non-Negotiable Quality Invariants
1. **Tinh Bàn 12 Cung Precision:** Inner-perimeter SVG sightlines (`[100..300] × [100..300]` in `400×400` viewBox) + equal `repeat(4, minmax(..., 1fr))` rows (zero lines crossing star text); centered bold Chính Tinh; 2-col Cát (left) / Hung (right-aligned); desktop inner-anchored `TUẦN`/`TRIỆT` seam bridges (zero outer overflow, zero duplicate inline pills); mobile `375px` `.is-mobile-overview` fits 100% cleanly inside viewport.
2. **A4 Print Sheet (`@media print`):** Always archival white paper, `print-color-adjust: exact`, 5 Ngũ Hành colors, 2-col Cát/Hung, inner Mệnh Tam Hợp lines, Page 1 height `<= 1055px`.
3. **Engineering Gates:** `pnpm run validate:data`, `pnpm run typecheck`, `pnpm run test`, `pnpm run build` all pass; entry JS `index-*.js < 280,000 B`; `0` `.map` files; `AGPL-3.0-only`; 0 login/paywall/donation prompts; `INVARIANT_ONLY` masked mode never leaks shichen; `0px` horizontal overflow at `375px` & `390px`; `>= 44×44px` tap targets; Axe WCAG 2.1 AA 0 serious/critical issues.
