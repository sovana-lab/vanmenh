# Vận Mệnh Studio v5 — Self-Improving Evolution Ledger

> Rule: Every Ralph-Visual iteration runs `pnpm run typecheck; pnpm run test; node ops/studio-v5/eval.mjs --build --iter <N>` + Vision Critic inspection on the 7 PNG snapshots.
> **Score improves & tests pass & Vision Critic approves → `git commit` (KEEP). Regresses or breaks any gate → `git checkout -- .` (REVERT).**

| Iter | Story | Score (Before → After) | Decision | Commit | Key Findings & Next Highest-Leverage Target |
| :---: | :---: | :---: | :---: | :---: | :--- |
| 0 | Baseline | `0 → 65/100` | BASELINE | — | Engineering 20/20 · Geometry 20/20 · A11y 15/15 · Print 10/10 · Studio v5 Arch **0/35** (`legacyThemeCssLines=5832`, `hasTailwindV4=false`, `hasRadixOrVaul=false`, `hasSplitStudio=false`, `prdPassed=0/10`) → Start `V5-01` |
| 1 | `V5-01` | `65 → 77/100` | KEEP | `feat(v5-01)` | Tailwind v4 + `@tailwindcss/vite`, Radix/Vaul + 11 `ui/*` primitives, `app.css` + `print.css` split; entry `187,326 B`, 0 regressions, Vision Critic `PASS` (`5.5/10`) → Start `V5-02` |
| 2 | `V5-02` | `77 → 78/100` | KEEP | `feat(v5-02)` | `RootRouter` (`/`, `/app`, `/agents`, `/app?demo=1`, legacy auto-redirect), `/app` Obsidian default (`son-mai` on Desktop & Mobile 375/390), `agent-browser` routes verified, Vision Critic `PASS` (`8.5/10`) → Start `V5-03` |
| 3 | `V5-03` | `78 → 86/100` | KEEP | `feat(v5-03)` | `StudioShell` (collapsible 224/60px Left Rail + 6 views, Mobile 54px Topbar + 4-tab Bottom Nav); fixed `vm-print-hide` blank-print bug & static tab occlusion; `agent-browser` probed, Vision Critic `PASS` (`8.6/10`) → Start `V5-04` |
| 4 | `V5-04` | `86 → 87/100` | KEEP | `feat(v5-04)` | `useBirthProfileForm` + sleek 4-row `BirthProfileForm` + responsive `BirthProfileDialog` (Radix Dialog / Vaul Drawer), slimmed `Step1Calibration` to 49 lines, bundle dropped to `217,846 B`, Vision Critic `PASS` (`8.7/10`) → Start `V5-05` |
| 5 | `V5-05` | `87 → 88/100` | KEEP | `feat(v5-05)` | 58/42 Split Studio (`ChartToolbar` 1-row, `PalaceEditorialSheet` `gridHeight=779px` fit in 1440×900, `LiveReadingInspector` 4 unclipped tabs + Expand-to-Focus, `PalaceDetailContent` shared + Vaul mobile drawer), `index-*.js` `219,218 B`, Vision Critic `PASS` (`9.2/10`) → Start `V5-06` |
| 6 | `V5-06` | `88 → 89/100` | KEEP | `feat(v5-06)` | `ShareChartDialog` (Radix/Vaul + privacy `#hash` mask + `.TXT` copy), `print.css` & `PrintFullDossier` A4 Page 1 polish (`page1HeightPx=1000`, crisp right margin, ivory Thiên Bàn safe-zone, clean `TUẦN`/`TRIỆT` & zero sliced `Trụ Tháng`), Poster/XRay `z-70`, `index-*.js` `219,696 B`, Vision Critic `PASS` (`8.9/10`) → Ready for `V5-07` |
