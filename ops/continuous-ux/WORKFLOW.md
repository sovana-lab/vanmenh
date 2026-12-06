# Vận Mệnh — Autonomous 15-Minute Continuous UX Improvement Workflow

This protocol governs recurring 15-minute autonomous UX audit, refinement, verification, and production deployment cycles for `https://vanmenh-tuvi.vercel.app` (source in `/home/antigravity/sovana-lab/vanmenh`, specification in `TEST_INFRA.md`).

---

## 1. Cron Ownership & Anti-Duplication Rules

1. **Single Orchestrator Cron:** At most **ONE** recurring `*/15 * * * *` daemon schedule (`IsDaemon: true`, `ExactTiming: false`) may exist at any time, owned exclusively by the top-level Project Orchestrator (or its explicit self-successor).
2. **Pre-Registration Check:** Before registering a recurring schedule, the owner MUST run `manage_task(Action="list")` and verify zero active UX improvement cron jobs already exist.
3. **Subagent Prohibition:** Worker, Explorer, Reviewer, and QA subagents MUST NEVER call `schedule` to create duplicate crons.
4. **Pause / Halt Mechanism:** If `BACKLOG.md` has `0` open actionable items and the live site scores `>= 23.0 / 25` with all 8 Hard Gates green, a cycle acts as a lightweight **Monitor & Verify** heartbeat (running `audit:live` + `impeccable detect` and recording a no-op verification entry if clean).

---

## 2. Single-Instance Lockfile Guard (`os.tmpdir()`)

To prevent overlapping 15-minute executions without polluting the Git working tree or Vercel deployments, every cycle MUST acquire a lockfile in `os.tmpdir()` (never inside the git repository):

- **Lockfile path:** `path.join(os.tmpdir(), 'vanmenh-ux-loop-lock.json')`
- **TTL:** `12` minutes active cycle TTL (`720_000 ms`, safely below the `15`-minute `900_000 ms` cadence ceiling).
- **Schema:**
  ```json
  {
    "pid": 12345,
    "cycleId": "cycle-2",
    "startedAt": "2026-11-25T06:30:00.000Z",
    "expiresAtMs": 1795588920000
  }
  ```
- **Acquisition Logic:**
  1. If `vanmenh-ux-loop-lock.json` exists, parse it; if `Date.now() < expiresAtMs`, abort immediately and record `SKIPPED_OVERLAP` without modifying code or deploying.
  2. If stale (`Date.now() >= expiresAtMs`) or invalid JSON, overwrite with a fresh lock (`startedAt`, `expiresAtMs = Date.now() + 720_000`).
  3. Always remove the lockfile inside a `finally` block when the cycle finishes or rolls back.

---

## 3. Step-by-Step 15-Minute Cycle Protocol

Each scheduled trigger executes the following 10 steps sequentially from `/home/antigravity/sovana-lab/vanmenh`:

1. **Acquire Lock & Check Git Tree:**
   - Acquire `os.tmpdir()/vanmenh-ux-loop-lock.json`.
   - Check `git status --porcelain`. Note that the baseline MUST be committed before starting the `*/15 * * * *` daemon cron; if unexpected dirty state blocks safe rollback, log `BLOCKED_DIRTY_TREE` in `CYCLE_LOG.md`, release lock, and stop.
2. **Audit Current Live Production:**
   - Run `pnpm run audit:live -- --url https://vanmenh-tuvi.vercel.app --json`.
   - Run `npx --no-install impeccable detect https://vanmenh-tuvi.vercel.app` and `npx --no-install impeccable detect --viewport 375x812 https://vanmenh-tuvi.vercel.app`.
   - If any live Hard Gate fails, prioritize fixing the regression immediately ahead of feature backlog items.
3. **Select Top 1–2 Backlog Items:**
   - Read `ops/continuous-ux/BACKLOG.md` and pick the highest-priority `OPEN` item(s) (`P1` -> `P2` -> `P3`) scoped cleanly to finish within the 15-minute cycle budget.
4. **Implement Minimal, Clean Fix:**
   - Re-read target files before editing; obey `PRODUCT.md`, `DESIGN.md`, and `.agent/rules/anti-ai-slop-design.md` (zero AI-slop, zero raw hex literals in `.tsx`, zero jargon in default views, `>= 44×44px` controls).
   - Keep changes strictly minimal and add/update focused unit or E2E coverage where appropriate.
5. **Run Full Pre-Deploy Verification Suite:**
   - `pnpm run validate:data`
   - `pnpm run typecheck`
   - `pnpm run build` (confirm `apps/web/dist/assets/index-*.js` `< 280 KB`)
   - `pnpm run test`
   - `pnpm --filter @vanmenh/web test:e2e`
   - `node apps/web/tests/e2e/acceptance-ux.e2e.mjs` (runs the full 4-tier opaque-box suite; add `-- --v2` when auditing V2 Cloud Loop milestones)
   - `node ops/continuous-ux/audit-3d-sanctuary.mjs --serve --json`
   - `npx --no-install impeccable detect apps/web/src` (must exit `0`)
   - `pnpm run audit:live -- --serve --json` (and live local `impeccable detect http://127.0.0.1:<port>` + `--viewport 375x812`, must exit `0`).
6. **Rollback Guard on Failure:**
   - If any pre-deploy gate fails and cannot be cleanly resolved within the cycle window:
     - Revert tracked code edits (`git checkout -- apps/web packages`) and remove any cycle-created untracked files (`git clean -fd -- apps/web packages`, safe after Step 1 confirms a clean committed baseline) so the tree is clean.
     - Append a `BLOCKED / REVERTED` entry to `ops/continuous-ux/CYCLE_LOG.md` with exact failure output.
     - Release the `os.tmpdir()` lockfile and **NEVER** deploy broken code.
7. **Commit & Deploy to Production:**
   - Commit verified changes on the active branch (and push when remote sync is configured).
   - Deploy from `/home/antigravity/sovana-lab/vanmenh` via `npx vercel --prod --yes` and capture the deployment URL/ID.
8. **Post-Deploy Live Production Verification:**
   - Run `pnpm run audit:live -- --url https://vanmenh-tuvi.vercel.app --json` (must exit `0` with `"passed": true`).
   - Run `npx --no-install impeccable detect https://vanmenh-tuvi.vercel.app` and `npx --no-install impeccable detect --viewport 375x812 https://vanmenh-tuvi.vercel.app` (both must exit `0`).
   - If post-deploy verification reveals an issue, immediately diagnose/rollback or redeploy a verified fix.
9. **Update `CYCLE_LOG.md` & `BACKLOG.md`:**
   - Record exact pre/post measurements, updated 25-point Rubric score (`mobile` & `desktop`), deployment ID, changed files, and mark completed backlog items `DONE` while queueing any newly discovered UX caveats.
10. **Release Lock:**
    - Remove `os.tmpdir()/vanmenh-ux-loop-lock.json` cleanly in `finally` and verify `git status --short` leaves zero stray lockfiles or temporary artifacts in the repo.
