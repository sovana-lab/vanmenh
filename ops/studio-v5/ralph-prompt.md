# Ralph-Visual Autonomous Loop Prompt

Work ONLY inside `e:\tuvi-master\vanmenh` (do NOT edit `e:\tuvi-master\sovana` or top-level workspace docs).
Preserve **"Giấy Dó & Ấn Chu Sa"** (`hoang-giay`: `#FAF8F4` / `#FFFDF9`, `#1C1917`, `#B52B1E`, `#9A7220`) as default and warm **"Sơn Mài"** (`son-mai`: `#12110F` / `#1A1815`, `#F3ECE1`, `#C93B2B`) dark mode.

Run a **Ralph-Visual self-improving loop** until all stories in `ops/studio-v5/prd.json` have `passes: true` AND `totalScore >= 95`:
1. Read `ops/studio-v5/SPEC.md`, `ops/studio-v5/prd.json`, and `ops/studio-v5/LEDGER.md`.
2. Pick the **single highest-priority incomplete story** (`passes: false`) — or if all stories pass, pick the top visual defect from the latest screenshots.
3. Implement ONLY that story cleanly on `refactor/studio-v5` (Windows PowerShell 5.1: use `;`, never `&&`).
4. Run `pnpm run typecheck; pnpm run test; node ops/studio-v5/eval.mjs --build --iter <N>`.
5. **NEVER judge UI from raw DOM (use the 3-Layer Visual Oracle):**
   - **Visual Critic:** Delegate reading the PNGs in `ops/studio-v5/snapshots/iter-<N>/` to a **read-only Vision Critic helper** (returning text-only critiques + 0–10 aesthetic score vs Giấy Dó & Ấn Chu Sa / Sơn Mài restraint) so screenshots never bloat your main context.
   - **Interactive Flow Probe:** Use `node apps/web/scripts/audit-ui-regression.mjs` or `agent-browser` to verify clicks, tabs, Vaul drawers, Dialog states, and secondary views across `375x812`, `390x844`, and `1440x900`.
6. **KEEP or REVERT:** If tests pass, `totalScore` did not regress, and Vision Critic finds no major visual bug → mark story `passes: true` in `prd.json`, append 1 row to `LEDGER.md`, and `git commit`. Otherwise fix or `git checkout -- .` (REVERT) and log the lesson in `LEDGER.md`.
