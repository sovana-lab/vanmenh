# VẬN MỆNH Studio v5 — Architectural Spec (Ralph-Visual North Star)

> **HARD SAFETY:** Local-only work on branch `refactor/studio-v5` inside `e:\tuvi-master\vanmenh`.
> **FORBIDDEN:** `git push`, `vercel`, `npm publish`, editing `main`, modifying `e:\tuvi-master\sovana` or `vanmenh/api/*` or `kb/*` or `rectification-bank/*`.

## 1. Product Architecture (Dual Surface)
- **`/` — Editorial Storytelling Landing (`starask.io` / `ziwei.pro` rhythm):**
  - Alternating **Obsidian Dark (`#070708`) ↔ Warm Ivory (`#F7F5F0`)** editorial sections.
  - Zero form wall on `/`. Showcase real live v5 components (12-palace astrolabe preview, Split Inspector preview, Hợp Bàn/Trạch Nhật bento, `npx -y sovana-mcp` card).
  - Primary CTA `Lập lá số miễn phí →` (`/app`) + secondary `Xem thử lá số mẫu` (`/app?demo=1`).
- **`/app` — Pro Split Studio:**
  - **Desktop (`>= 1024px`):** Collapsible Left Rail (`224px` / `60px` icon rail: saved profiles, `+ Lập mới`, 6 clean workspace views, theme & audio toggle) + **Split View** (Left ~58% interactive 12-Palace Tinh Bàn + single compact toolbar; Right ~42% independently scrollable Live Reading Inspector synced to the selected palace: `Tổng Quan (Bắt Mạch)` · `Cung Đang Chọn` · `6 Chương Sâu` · `Hỏi Chuyên Gia` + Expand-to-Focus reader button).
  - **Mobile (`< 1024px`, audited at `375×812` & `390×844`):** 4-item native Bottom Navigation Bar (`Lá Số`, `Luận Giải`, `Công Cụ`, `Hồ Sơ`) + **Vaul Bottom Sheet** (`vaul`) when tapping any palace.
  - **Onboarding & Edit (`BirthProfileDialog`):** Centered 4-row luxury card (`~520px`) + `Xem thử lá số mẫu trước` when uncast; `+ Hồ sơ mới` / `Sửa` opens in a Radix Dialog (desktop) / Vaul Sheet (mobile) without leaving Studio.
- **`/agents`:** AI Agents / MCP guide unified in Tailwind v4 + shadcn/ui.
- **Backwards Compatibility:** Any legacy link arriving at `/#name=...`, `/?tab=...`, or `/?step=2` MUST auto-route seamlessly into `/app` preserving full state.

## 2. Tech Stack & Design System
- Keep **Vite + React 18 + TS + `sovana-*@0.3.1` + Vercel `/api/*`** untouched.
- Adopt **Tailwind CSS v4 (`@tailwindcss/vite`) + `shadcn/ui` (`@radix-ui/*`, `vaul`, `class-variance-authority`, `clsx`, `tailwind-merge`) + `motion` + `lucide-react`**.
- Retire `apps/web/src/styles/theme.css` (5,700 lines) completely into:
  - `apps/web/src/styles/app.css` (Tailwind v4 + `@theme` semantic tokens)
  - `apps/web/src/styles/print.css` (isolated `@media print` A4 stylesheet)
- **Default `/app` Theme — Sơn Mài Obsidian (`[data-theme="son-mai"]`):**
  - Canvas `#070708` / `#0B0A09`, Surface `#121214`, Recessed `#18171A`, Elevated `#201E22`
  - Ink `#EEEAE0` / `#D3CEC4` / `#AAA79F`, Hairlines `rgba(238,234,224,0.12)` / `rgba(213,170,130,0.42)`
  - Accents: Champagne Sand `#D5AA82` / `#E8C79F`, Cinnabar Vermilion `#B82914` / `#FF9682`
  - 5 Elements (WCAG AA >= 6.5:1): Kim `#DCE3EE`, Mộc `#6CE8A4`, Thủy `#74C0FF`, Hỏa `#FF8575`, Thổ `#F6CA5E`
- **1-Click Light Theme — Hoàng Giấy (`[data-theme="hoang-giay"]`):**
  - Canvas `#FAF6EE`, Surface `#FFFDF9`, Recessed `#F4EDE0`, Ink `#1C1917` / `#443C34` / `#6E6254`, Vermilion `#991B1B`, Gold `#9A6F22`
  - 5 Elements: Kim `#475569`, Mộc `#116938`, Thủy `#0D4EA6`, Hỏa `#B91C1C`, Thổ `#8A530B`
- **Fonts (self-hosted WOFF2):** Display `'Chiron Sung HK Variable'`, Classical `'LXGW WenKai TC'`, Sans `'Be Vietnam Pro'`, Code `'JetBrains Mono'`.

## 3. Non-Negotiable Quality Invariants
1. **Tinh Bàn 12 Cung Precision:** Inner-perimeter SVG sightlines (`[100..300] × [100..300]` in `400×400` viewBox) + equal `repeat(4, minmax(..., 1fr))` rows (zero lines crossing star text); centered bold Chính Tinh; 2-col Cát (left) / Hung (right-aligned); desktop inner-anchored `TUẦN`/`TRIỆT` seam bridges (zero outer overflow, zero duplicate inline pills); mobile `375px` hides seam bridges and shows compact inline `[T]`/`[Tr]`.
2. **A4 Print Sheet (`@media print`):** Always archival white paper, `print-color-adjust: exact`, 5 Ngũ Hành colors, 2-col Cát/Hung, inner Mệnh Tam Hợp lines, Page 1 height `<= 1055px`.
3. **Engineering Gates:** `pnpm run typecheck`, `pnpm run test`, `pnpm run build` all pass; entry JS `index-*.js < 280,000 B`; `0` `.map` files; `AGPL-3.0-only`; 0 login/paywall/donation prompts; `INVARIANT_ONLY` masked mode never leaks shichen; `0px` horizontal overflow at `375px` & `390px`; `>= 44×44px` tap targets; Axe WCAG 2.1 AA 0 serious/critical issues.
