# Ralph-Visual Autonomous Loop Prompt (Paste into Orca / Automation)

> Copy everything below the line into Orca (`Orchestrator Neon XHigh`) or an Orca Task/Automation.
> Each run advances cleanly on local branch `refactor/studio-v5` with zero context bloat and zero remote side effects.

---

Work ONLY inside `e:\tuvi-master\vanmenh` on local branch `refactor/studio-v5`.
**STRICTLY FORBIDDEN:** `git push`, `vercel`, `npm publish`, touching `main`, or editing `api/*` / `sovana`.

Run a **Ralph-Visual self-improving loop** (up to 6 iterations per session, or stop early if all stories in `ops/studio-v5/prd.json` have `passes: true` AND `totalScore >= 95`):
1. Read `ops/studio-v5/SPEC.md`, `ops/studio-v5/prd.json`, and `ops/studio-v5/LEDGER.md`.
2. Pick the **single highest-priority incomplete story** (`passes: false`) — or if all stories pass, pick the top visual defect from the latest screenshots.
3. Implement ONLY that story cleanly on `refactor/studio-v5` (Windows PowerShell 5.1: use `;`, never `&&`).
4. Run `pnpm run typecheck; pnpm run test; node ops/studio-v5/eval.mjs --build --iter <N>`.
5. **NEVER judge UI from raw DOM (use the 3-Layer Visual Oracle):**
   - **Visual Critic:** Delegate reading the 7 PNGs in `ops/studio-v5/snapshots/iter-<N>/` to a **read-only Vision Critic subagent** (returning text-only critiques + 0–10 aesthetic score vs `starask.io` Obsidian/Ivory restraint) so screenshots never bloat your main context.
   - **Interactive Flow Probe (CLI `agent-browser`):** When testing clicks, tabs, Vaul bottom drawers, or Dialog states against local `http://127.0.0.1:4185`, use the installed `agent-browser` CLI (`agent-browser open <url>`, `agent-browser set viewport 375 812`, `agent-browser snapshot -i`, `agent-browser click @e...`, `agent-browser screenshot --annotate`, `agent-browser close`) instead of dumping HTML DOM (`cua-driver` is reserved only if checking Android Emulator/`scrcpy` windows).
6. **KEEP or REVERT:** If tests pass, `totalScore` did not regress, and Vision Critic finds no major visual bug → mark story `passes: true` in `prd.json`, append 1 row to `LEDGER.md`, and `git commit` locally. Otherwise fix or `git checkout -- .` (REVERT) and log the lesson in `LEDGER.md`.
7. After finishing the batch, print a concise Vietnamese summary of commits, score trajectory, remaining stories, and the exact `pnpm --filter @vanmenh/web dev --host` URLs for local + mobile emulator review.
