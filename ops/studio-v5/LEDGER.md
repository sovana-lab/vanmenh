# Vận Mệnh Studio v5 — Self-Improving Evolution Ledger

> Rule: Every Ralph-Visual iteration runs `pnpm run typecheck; pnpm run test; node ops/studio-v5/eval.mjs --build --iter <N>` + Vision Critic inspection on the 7 PNG snapshots.
> **Score improves & tests pass & Vision Critic approves → `git commit` (KEEP). Regresses or breaks any gate → `git checkout -- .` (REVERT).**

| Iter | Story | Score (Before → After) | Decision | Commit | Key Findings & Next Highest-Leverage Target |
| :---: | :---: | :---: | :---: | :---: | :--- |
| 0 | Baseline | `0 → 65/100` | BASELINE | — | Engineering 20/20 · Geometry 20/20 · A11y 15/15 · Print 10/10 · Studio v5 Arch **0/35** (`legacyThemeCssLines=5832`, `hasTailwindV4=false`, `hasRadixOrVaul=false`, `hasSplitStudio=false`, `prdPassed=0/10`) → Start `V5-01` |
| 1 | `V5-01` | `65 → 77/100` | KEEP | `feat(v5-01)` | Tailwind v4 + `@tailwindcss/vite`, Radix/Vaul + 11 `ui/*` primitives, `app.css` + `print.css` split; entry `187,326 B`, 0 regressions, Vision Critic `PASS` (`5.5/10`) → Start `V5-02` |
