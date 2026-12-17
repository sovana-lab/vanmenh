# PR B Implementation Plan: Remote MCP Platform v2 (`2025-06-18`), Lossless Batched Drill-Downs & Discoverability

> **For agentic workers:** REQUIRED SUB-SKILL: Use `/swarm` (1 Orchestrator + isolated `workspace: "share"` workers + 1 blind QA verifier) with `test-driven-development` and `verification-before-completion`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `/api/mcp` into a spec-compliant `2025-06-18` Streamable HTTP Remote MCP platform by detaching `REMOTE_MCP_TOOLS` from vendored Rust WASM into a single-source TypeScript registry (`api/_lib/mcp/registry.ts`), unifying all birth inputs on `BirthInputV2` (with 3 legacy aliases, optional `time` for unknown hour, real `timeMode`), adding lossless batched drill-down tools (`inspect_ziwei_detail`, `get_grounded_reading`, HMAC `rectify_birth_hour`, `sweep_years <= 12`, `cast_vedic_chart`), fixing `analyze_hop_ban_synastry` `silo` drop and `cast_liuyao_iching` Zhouyi text, exposing static birth-free `vanmenh://` Resources & 4 Prompts, and shipping CI-verified discoverability (`/.well-known/mcp.json`, `/openapi.json`, `llms.txt`, `skill.md`, `/agents`) with zero forbidden bundle identifiers.

**Architecture:** Modular `api/_lib/mcp/{transport,registry,birthInputNormalizer,rectToken,resources,handlers,renderers}.ts` behind existing `api/agent.ts` (`0` new Vercel functions, `0` Rust WASM edits). Fast drill-down tools call `compileChartIR()` (~5 ms, bypassing the 1,863-rule DAG) and lazy asset loaders (`api/_lib/data.ts`), emitting symmetric Markdown + `structuredContent` matching declared `outputSchema`. Static discovery JSONs live in `apps/web/public/` exempted in both `vercel.json` and `apps/web/public/sw.js`.

**Tech Stack:** TypeScript 5.7, MCP Streamable HTTP `2025-06-18`, Vitest 4, Node 22 `crypto.createHmac`, `sovana-geo-time` / `sovana-kernel` / `sovana-solver` WASM (read-only vendored `0.7.0`), React 19 (`AgentsGuidePage.tsx`), Vercel Serverless (`<= 12` functions), PowerShell 5.1.

**Source Design Doc:** `docs/designs/2026-12-16-remote-mcp-platform-v2.md` (Design Doc B — `PR B`)
**Prerequisite:** `ADR-001` and `PR A1` merged into `main` (uses `shared/contracts/birthInput.ts`, `shared/contracts/corpusRegistry.ts`, `ReadingDocumentV2`; can run sequentially after `PR A2` or in parallel with `PR A2` on a separate worktree).

---

## Session & Execution Setup (Locked Decisions)

- **Worktree & Branch:** Start a fresh local session on a dedicated worktree branched from `main` (after `PR A1` merges) — e.g. `nguyenthanhthe/pr-b-remote-mcp-v2` at `C:/Users/Admin/orca/workspaces/vanmenh/pr-b-remote-mcp-v2`. **NEVER** modify `vendor/sovana-*-0.7.0.tgz` and **NEVER** add new serverless route files under `api/` (internal helper modules under `api/_lib/mcp/*.ts` do not count toward the 12-function Vercel cap).
- **Minimal Skill Playbook (Session 3):**
  - Orchestration & Quality: `/swarm` + `test-driven-development` + `verification-before-completion` + **CodeRabbit CLI** (silent infra: `agy-fast`, `context-mode`, `agentmemory`).
  - Domain on-demand: `api-and-interface-design` (for `registry.ts` JSON Schemas, `outputSchema`, and OpenAPI 3.1 contract design).
- **Swarm Worker Partition (Zero File Overlap):**
  - **Coordinator (Orchestrator):** Owns Task 1 (`birthInputNormalizer.ts`, `rectToken.ts`, `registry.ts` single source of truth), final integration merges, and tracker sync.
  - **Worker `mcp-core` (`workspace: "share"`):** Owns Tasks 2–4 (`resources.ts`, `handlers.ts`, `renderers.ts`, `transport.ts`, `mcpRemote.ts` facade, `agentOracle.ts` bugfixes, protocol & tool server tests).
  - **Worker `mcp-discovery` (`workspace: "share"`):** Owns Task 5 (`apps/web/public/.well-known/mcp.json`, `apps/web/public/openapi.json`, `vercel.json`, `apps/web/public/sw.js`, `llms.txt`, `skill.md`, `sitemap.xml`, `AgentsGuidePage.tsx`, `mcp-discovery-parity.test.ts`, verifying `bundle-security.test.ts`).
  - **Worker `qa-blind` (`workspace: "inherit"`, read-only verifier):** Owns Task 6 full blind QA & CodeRabbit CLI scan.

---

### Task 1: TypeScript MCP Registry, `BirthInputV2` Normalizer & Bounded HMAC `rectToken`

*(Activate `api-and-interface-design` for crisp `inputSchema` / `outputSchema` design.)*

**Files:**
- Create: `api/_lib/mcp/birthInputNormalizer.ts`
- Create: `api/_lib/mcp/rectToken.ts`
- Create: `api/_lib/mcp/registry.ts`
- Create: `tests/server/mcp-registry-and-normalizer.test.ts`

- [ ] **Step 1: Write failing unit tests (`tests/server/mcp-registry-and-normalizer.test.ts`)**
  - `birthInputNormalizer`: verify unified flat `BirthInputV2` plus all 3 legacy aliases (`date/time`, `year/month/day`, `birth.utcIso`) normalize to identical canonical structures; verify missing `time` yields `hourCertaintyMode: 'UNKNOWN'`; verify `timeMode: 'true-solar'` is preserved (never forced to `'civil'`).
  - `rectToken`: sign/verify bounded HMAC token (`<= 4 KB`, TTL 30 min, `0` PII keys); reject tampered, expired, or oversized (`> 4 KB`) tokens.
  - `registry.ts`: verify every tool declares `name`, `title`, `description`, `annotations`, `inputSchema`, and `outputSchema` **without calling `vanmenhWasm("mcp.remoteToolsJson", {})`**; verify `RESOURCE_TEMPLATES` declares `vanmenh://excerpts/{id}` and `vanmenh://rules/{id}`; verify `MCP_PROMPTS` declares 4 canonical prompts (`read_full_chart_vi`, `unknown_hour_triage`, `compare_relationship_hopban`, `annual_timing_review`).
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-registry-and-normalizer.test.ts`
- [ ] **Step 3: Implement `birthInputNormalizer.ts`, `rectToken.ts`, and `registry.ts`**
  - Preserve legacy tool names (`resolve_vietnam_location`, `convert_vietnam_calendar`, `find_auspicious_dates`, `ask_ziwei_master`, Western tools) for 100% backward compatibility while adding the 5 lossless drill-down/new tools (`inspect_ziwei_detail`, `get_grounded_reading`, `rectify_birth_hour`, `sweep_years`, `cast_vedic_chart`).
- [ ] **Step 4: Run test & typecheck to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-registry-and-normalizer.test.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run typecheck`
- [ ] **Step 5: Commit MCP Registry & Normalizer**
  - Command: `git add api/_lib/mcp/birthInputNormalizer.ts api/_lib/mcp/rectToken.ts api/_lib/mcp/registry.ts tests/server/mcp-registry-and-normalizer.test.ts; git commit -m "feat(mcp): detach Remote MCP tool registry from WASM and add unified BirthInputV2 normalizer and rectToken"`

---

### Task 2: Static Curated Corpus Resources (`vanmenh://`) & 4 Canonical Prompts

**Files:**
- Create: `api/_lib/mcp/resources.ts`
- Create: `tests/server/mcp-resources-security.test.ts`

- [ ] **Step 1: Write failing security & resolution tests (`tests/server/mcp-resources-security.test.ts`)**
  - Valid curated `vanmenh://excerpts/{id}` and `vanmenh://rules/{id}` return structured JSON with source title, locator, verified text, and `0` PII.
  - Forbidden/blocked IDs MUST be rejected with structured MCP errors:
    - `vanmenh://rules/II.11.2` (medical Tật Ách)
    - `vanmenh://rules/II.13.3.46` (blocked ambiguous rule)
    - `vanmenh://rules/III.3.2.16`, `III.3.2.17`, `III.3.2.18` (missing classical sources)
    - `vanmenh://rules/VM-CT-001` or any raw `kb/vanmenh_rules.json` entry
    - Any URI containing query params or birth-date segments.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-resources-security.test.ts`
- [ ] **Step 3: Implement `api/_lib/mcp/resources.ts`**
  - Index strictly from audited `readingSourceExcerpts*` and `shared/engine/rules/` allowlist matching `shared/contracts/corpusRegistry.ts`.
- [ ] **Step 4: Run test to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-resources-security.test.ts`
- [ ] **Step 5: Commit MCP static resources**
  - Command: `git add api/_lib/mcp/resources.ts tests/server/mcp-resources-security.test.ts; git commit -m "feat(mcp): add static birth-free vanmenh:// curated corpus resource resolver with strict blocklist"`

---

### Task 3: Lossless Batched Drill-Down Handlers, Legacy Tool Bugfixes & Symmetric Markdown Renderers

**Files:**
- Create: `api/_lib/mcp/handlers.ts`
- Create: `api/_lib/mcp/renderers.ts`
- Modify: `api/_lib/agentOracle.ts` (fix `silo`/`mode` drop in `synastry`, add Zhouyi hexagram text in `iching`, honor `timeMode`, sync `buildAgentManifest()` with `/api/mcp`)
- Create: `tests/server/mcp-drilldown-and-handlers.test.ts`

- [ ] **Step 1: Write failing handler & accuracy tests (`tests/server/mcp-drilldown-and-handlers.test.ts`)**
  - `cast_ziwei_bazi_chart`: returns `< 8 KB` compact summary, honors `timeMode: 'true-solar'`, returns 3-pillar `date_only` when `time` is omitted (never fabricates 12 palaces).
  - `inspect_ziwei_detail`: runs on fast `compileChartIR()` (verify `kb/vanmenh_rules.json` is NOT loaded!) and returns requested slices in 1 batched call (`palace:Quan Lộc`, `minor_stars` recovering all ~91 minor stars, `dai_han` all 10 cycles, `phi_tinh` Bắc Phái outgoing/incoming flights, `bazi_cycles` 10 Đại Vận, `compare_schools` 3-silo diff).
  - `get_grounded_reading`: returns full un-truncated Vietnamese claims (no 56–72 char truncation!), independent Bát Tự cross-check, inline curated excerpts, and `vanmenh://` resource URIs.
  - `rectify_birth_hour`: 2-step stateless session using `rectToken` via `api/_lib/rectification.ts` (returns question + posteriors + next `rectToken`, refuses lock below threshold).
  - `sweep_years`: succeeds for `<= 12` years, rejects `> 12` years with clear validation error.
  - `cast_vedic_chart`: calls `computeWestVedic()` and returns Jyotish chart + SHA-256.
  - `analyze_hop_ban_synastry`: preserves `silo` (`toan-thu` / `bac-phai-phi-tinh` / `nam-phai`) and `mode` (`HON_NHAN` / `HOP_TAC` / `CHA_ME_CON_CAI`).
  - `cast_liuyao_iching`: includes Zhouyi hexagram & line text from `getZhouyiHexagramMap()`.
  - Renderer symmetry: assert every tool returns BOTH non-empty Markdown `content[0].text` AND `structuredContent` matching its `outputSchema`.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-drilldown-and-handlers.test.ts`
- [ ] **Step 3: Implement `handlers.ts`, `renderers.ts`, and `agentOracle.ts` fixes**
  - Use per-asset lazy loaders from `api/_lib/data.ts` (`ensureGeoTimeReady`, `ensureKernelReady`, `ensureZhouyiReady`, `ensureRectificationReady`).
- [ ] **Step 4: Run handler tests + `agent-oracle.test.ts` to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-drilldown-and-handlers.test.ts tests/server/agent-oracle.test.ts`
- [ ] **Step 5: Commit MCP handlers & renderers**
  - Command: `git add api/_lib/mcp/handlers.ts api/_lib/mcp/renderers.ts api/_lib/agentOracle.ts tests/server/mcp-drilldown-and-handlers.test.ts; git commit -m "feat(mcp): add lossless batched drill-downs, Vedic tool, HMAC rectification, and fix synastry/Zhouyi bugs"`

---

### Task 4: Streamable HTTP `2025-06-18` Transport & `mcpRemote.ts` Facade

**Files:**
- Create: `api/_lib/mcp/transport.ts`
- Modify: `api/_lib/mcpRemote.ts` (thin backward-compatible facade re-exporting `handleRemoteMcp` and `REMOTE_MCP_TOOLS` from `api/_lib/mcp/`)
- Create: `tests/server/mcp-remote-v2-protocol.test.ts`
- Modify: `tests/server/mcp-remote.test.ts` (keep legacy compatibility green alongside new `2025-06-18` assertions)

- [ ] **Step 1: Write failing protocol conformance tests (`tests/server/mcp-remote-v2-protocol.test.ts`)**
  - `initialize` negotiates `2025-06-18` (and honors `2025-03-26` when explicitly requested), declares `capabilities: { tools, resources, prompts }`, echoes `MCP-Protocol-Version` header and `X-Request-Id`.
  - `GET /api/mcp` with `Accept: text/event-stream` returns `405 Method Not Allowed`; regular `GET /api/mcp` returns `200` JSON discovery listing all tools, resource templates, and prompts from `registry.ts`.
  - `POST /api/mcp` with JSON-RPC batch array `[...]` returns `-32600` (removed in `2025-06-18`).
  - `tools/list`, `resources/templates/list`, `resources/read`, `prompts/list`, `prompts/get`, `notifications/initialized` (`202`), `ping` all conform to `2025-06-18`.
  - Every JSON-RPC call emits 1 Zero-PII structured telemetry log via `api/_lib/telemetry.ts`.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-remote-v2-protocol.test.ts`
- [ ] **Step 3: Implement `api/_lib/mcp/transport.ts` and slim `api/_lib/mcpRemote.ts` facade**
- [ ] **Step 4: Re-run protocol + legacy MCP tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-remote-v2-protocol.test.ts tests/server/mcp-remote.test.ts`
- [ ] **Step 5: Commit `2025-06-18` transport**
  - Command: `git add api/_lib/mcp/transport.ts api/_lib/mcpRemote.ts tests/server/mcp-remote-v2-protocol.test.ts tests/server/mcp-remote.test.ts; git commit -m "feat(mcp): implement Streamable HTTP 2025-06-18 transport with resources, prompts, and telemetry"`

---

### Task 5: Static Discoverability (`/.well-known/mcp.json`, `/openapi.json`), `vercel.json`/`sw.js` Exemptions & `/agents` Two-Track Guide

**Files:**
- Create: `apps/web/public/.well-known/mcp.json`
- Create: `apps/web/public/openapi.json`
- Modify: `vercel.json` (exempt `\.well-known/mcp\.json$` and `openapi\.json$` at line 22 + JSON/CORS headers)
- Modify: `apps/web/public/sw.js` (add `'/.well-known/mcp.json'` and `'/openapi.json'` to `NON_HTML_DISCOVERY_EXACT` + bump `CACHE_NAME` to `'vanmenh-shell-v0.9.0'`)
- Modify: `apps/web/public/llms.txt`, `apps/web/public/skill.md`, `apps/web/public/sitemap.xml`
- Modify: `apps/web/src/components/AgentsGuidePage.tsx` (Two-Track layout: Track 1 Hosted Remote MCP `/api/mcp` 1-click copy → Track 2 Local Stdio `npx -y sovana-mcp` offline)
- Create: `tests/server/mcp-discovery-parity.test.ts`

- [ ] **Step 1: Write failing CI discovery-parity test (`tests/server/mcp-discovery-parity.test.ts`)**
  - Read live tool names, resource templates, and prompt names directly from `api/_lib/mcp/registry.ts` and assert 100% parity with:
    - `apps/web/public/.well-known/mcp.json`
    - `apps/web/public/openapi.json`
    - `apps/web/public/llms.txt` (must feature `/api/mcp` and `/.well-known/mcp.json`)
    - `apps/web/public/skill.md`
    - `apps/web/src/components/AgentsGuidePage.tsx` (must show both Remote `/api/mcp` and Local `sovana-mcp` tracks)
  - Assert `vercel.json` SPA catch-all regex does NOT swallow `/.well-known/mcp.json` or `/openapi.json`.
  - Assert `apps/web/public/sw.js` `NON_HTML_DISCOVERY_EXACT` includes both paths and `CACHE_NAME` was bumped beyond `v0.8.0`.
- [ ] **Step 2: Run parity test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-discovery-parity.test.ts`
- [ ] **Step 3: Create `.well-known/mcp.json` & `openapi.json`, update `vercel.json`, `sw.js`, `llms.txt`, `skill.md`, `sitemap.xml`, and `AgentsGuidePage.tsx`**
  - **SECURITY INVARIANT:** Verify neither `.well-known/mcp.json` nor `openapi.json` contains ANY forbidden identifier from `tests/server/bundle-security.test.ts` (`sovana-kernel`, `sovana-solver`, `sovana-geo-time`, `@vanmenh/kb`, `VM-CT-`, `VM-PT-`, `ephemeris_1900_2100.bin`).
- [ ] **Step 4: Build & run parity + bundle-security tests to verify GREEN**
  - Command: `pnpm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm exec vitest run --config vitest.server.config.ts tests/server/mcp-discovery-parity.test.ts tests/server/bundle-security.test.ts`
- [ ] **Step 5: Commit discoverability & `/agents` guide**
  - Command: `git add apps/web/public vercel.json apps/web/src/components/AgentsGuidePage.tsx tests/server/mcp-discovery-parity.test.ts; git commit -m "feat(mcp): add .well-known/mcp.json, openapi.json, SW/Vercel exemptions, and CI-verified discovery parity"`

---

### Task 6: Blind QA Verification, CodeRabbit CLI & Tracker Sync (`PR B`)

*(Executed by blind `qa-blind` worker who wrote zero feature code.)*

**Files:**
- Modify: `docs/project/HANDOFF.md`, `docs/project/TASKS.csv`, `docs/project/CHECKS.csv`

- [ ] **Step 1: Run all automated blind QA gates**
  1. `pnpm run validate:data`
  2. `pnpm run typecheck`
  3. `pnpm run build` (`index-*.js < 280,000 B`, `0 .map`, `api/` route count `<= 12`).
  4. `pnpm run test` (100% pass across web, differential, and server suites, including `bundle-security.test.ts` and `mcp-discovery-parity.test.ts`).
  5. `pnpm run test:guardrails` & `pnpm run project:test`.
  6. `pnpm run test:e2e` & `pnpm run test:qa-sweep` (verify `/agents` renders cleanly with 0 Axe/overflow/console errors on all 4 viewports).
- [ ] **Step 2: Run CodeRabbit CLI on full `PR B` diff and close all Critical/Major findings**
  - Command: `coderabbit review --plain --base main`
- [ ] **Step 3: Sync project trackers & open `PR B`**
  - Command: `pnpm run project:snapshot; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run project:check`
  - Push branch and open PR B (do NOT auto-merge without explicit user approval).

---

## Copy-Paste Kickoff Prompt for Session 3 (Local Worktree + Swarm — After PR A1 Merges)

```text
/swarm Triển khai PR B (Remote MCP Platform v2 chuẩn 2025-06-18) theo đúng kế hoạch tại docs/superpowers/plans/2026-12-16-pr-b-remote-mcp-platform-v2.md (thiết kế gốc tại docs/designs/2026-12-16-remote-mcp-platform-v2.md). Tạo nhánh mới từ main trên worktree riêng, không sửa tarball Rust WASM trong vendor/, không thêm serverless route mới trong api/ (giữ <= 12 functions; cho phép helper dưới api/_lib/mcp/), và kiểm chắc .well-known/mcp.json + openapi.json qua được tests/server/bundle-security.test.ts cùng miễn trừ vercel.json + sw.js. Điều phối 1 Orchestrator + worker cô lập (mcp-core, mcp-discovery) + 1 QA mù độc lập (qa-blind). Dùng bộ skill tối giản: TDD + verification-before-completion + CodeRabbit CLI (+ api-and-interface-design cho registry & OpenAPI). Dừng sau khi QA mù xanh toàn bộ và mở PR B chờ tôi duyệt merge.
```
