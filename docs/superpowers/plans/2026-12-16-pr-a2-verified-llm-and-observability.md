# PR A2 Implementation Plan: Tokenized Verifier v2, Gemini 2.5 Flash, Upstash Cache & Zero-PII Telemetry

> **For agentic workers:** REQUIRED SUB-SKILL: Use `/swarm` (1 Orchestrator + isolated `workspace: "share"` workers + 1 blind QA verifier) with `test-driven-development` and `verification-before-completion`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable optional, non-jumping AI chapter synthesis on Vận Mệnh Web with zero star hallucinations (closing the auxiliary-star, Tứ Hóa, and Tuần–Triệt blind spot of the old regex verifier) using a 2-tier architecture (`Gemini 2.5 Flash` + Upstash Redis versioned cache + daily budget circuit breaker → `PR A1` deterministic prose), reusing existing `api/expert/[action].ts` (`0` new Vercel functions) and `UPSTASH_REDIS_REST_*` (`0` new npm dependencies), plus lazy data loaders and Zero-PII `X-Request-Id` structured telemetry.

**Architecture:** `POST /api/chart/bundle` mints a short-lived Zero-PII HMAC `enhanceToken` when `ENABLE_LIVE_READING_LLM=true`. When a reader clicks *"Diễn giải sâu bằng AI"* on a chapter, `POST /api/expert/reading-agent` verifies the token + `packetHash`, checks Upstash Redis (`vm:read:v2:<ruleVer>:<promptVer>:<topic>:<packetHash>`, TTL 30d), checks the daily budget circuit breaker (`DAILY_LLM_CALL_LIMIT=500`), calls `Gemini 2.5 Flash` (`thinkingBudget: 0`, JSON `responseSchema`) constrained to closed **Tokenized Entity Handles** (`[[S*]]`, `[[B_S*]]`, `[[P*]]`, `[[R*]]`, `[[BZ*]]`), runs 4-step `verifyAndHydrateReadingDraftV2`, caches verified prose, and renders it in an additive panel without overwriting or shifting the deterministic text.

**Tech Stack:** TypeScript 5.7, React 19, Vitest 4, Node 22 `crypto.createHmac`, Gemini REST API (`gemini-2.5-flash`), Upstash Redis REST API (shared with `rateLimit.ts`), Vercel Serverless (`<= 12` functions), PowerShell 5.1.

**Source Design Doc:** `docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md` (Design Doc A — `PR A2`)
**Prerequisite:** `ADR-001` and `PR A1` merged into `main`.

---

## Session & Execution Setup (Locked Decisions)

- **Worktree & Branch:** Start a fresh local session after `PR A1` merges into `main`. Create new branch & worktree from `main` — e.g. `nguyenthanhthe/pr-a2-verified-llm` at `C:/Users/Admin/orca/workspaces/vanmenh/pr-a2-verified-llm`. Can run in parallel with Session 3 (`PR B`) on a separate worktree since files are disjoint (only coordinate `api/_lib/data.ts` and `api/_lib/telemetry.ts` if running concurrently; safer to land Task 1 first or run sequentially).
- **Minimal Skill Playbook (Session 2):**
  - Orchestration & Quality: `/swarm` + `test-driven-development` + `verification-before-completion` + **CodeRabbit CLI** (silent infra: `agy-fast`, `context-mode`, `agentmemory`).
  - Domain on-demand: `frontend-a11y` (for Task 6 opt-in AI panel accessibility & focus preservation).
- **Swarm Worker Partition (Zero File Overlap):**
  - **Coordinator (Orchestrator):** Owns Task 1 (`data.ts` lazy loaders + `upstashRest.ts` + `telemetry.ts` + `enhanceToken.ts`), final merges, empirical 20-chart canary run (`Task 7`), and tracker sync.
  - **Worker `verifier-llm` (`workspace: "share"`):** Owns Tasks 2–4 (`readingEntityCatalog.ts`, `readingVerifierV2.ts`, `geminiReadingClient.ts`, `readingCache.ts`, `readingAgent.ts`, delete `deepRead.ts`, remove `createRagflowSourceRetriever` stub, adversarial unit tests).
  - **Worker `api-web-optin` (`workspace: "share"`):** Owns Tasks 5–6 (`api/chart/bundle.ts`, `api/expert/[action].ts`, `PlainReadingView.tsx` non-jumping opt-in AI upgrade panel, `apiClient.ts`, `viewModels.ts`, Web + API integration tests).
  - **Worker `qa-blind` (`workspace: "inherit"`, read-only verifier):** Owns Task 7 automated gates + CodeRabbit CLI scan.

---

### Task 1: Lazy Data Loaders, Shared Upstash REST Client, Zero-PII Telemetry & HMAC `enhanceToken`

**Files:**
- Modify: `api/_lib/data.ts`
- Create: `api/_lib/upstashRest.ts`
- Modify: `api/_lib/rateLimit.ts` (delegate Upstash REST pipeline calls to `upstashRest.ts`)
- Create: `api/_lib/telemetry.ts`
- Create: `api/_lib/enhanceToken.ts`
- Create: `tests/server/enhance-token-and-infra.test.ts`

- [ ] **Step 1: Write failing unit tests (`tests/server/enhance-token-and-infra.test.ts`)**
  - Lazy loaders: assert `ensureGeoTimeReady()` / `ensureKernelReady()` do NOT parse `kb/vanmenh_rules.json` or `question_bank.json`, while `ensureServerDataReady()` keeps full backward compatibility.
  - `enhanceToken`: sign and verify valid token (`chartSha256`, `topicHashes`, `exp`); reject tampered signature, expired `exp`, mismatched `packetHash`, and assert `findForbiddenPiiKeys(decodedPayload)` is empty.
  - `telemetry.ts`: assert `X-Request-Id` header generation and single-line JSON log containing `requestId`, `route`, `topic`, `packetHash`, `tierAttempted`, `tierSucceeded`, `cacheStatus`, `verifierOk`, `violationCodes`, `wasmColdStart`, `durationMs`, `payloadBytes`, `rateLimitBackend` with `0` PII keys.
  - `upstashRest.ts`: mock `fetch` for pipeline `GET`/`SET EX`/`INCR`/`EXPIRE` and verify graceful timeout (`1_500 ms`) fallback.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/enhance-token-and-infra.test.ts`
- [ ] **Step 3: Implement `data.ts` lazy loaders, `upstashRest.ts`, `rateLimit.ts` refactor, `telemetry.ts`, and `enhanceToken.ts`**
  - Zero new npm packages installed.
- [ ] **Step 4: Re-run infra tests + existing `rate-limit.test.ts` to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/enhance-token-and-infra.test.ts tests/server/rate-limit.test.ts`
- [ ] **Step 5: Commit shared infra layer**
  - Command: `git add api/_lib/data.ts api/_lib/upstashRest.ts api/_lib/rateLimit.ts api/_lib/telemetry.ts api/_lib/enhanceToken.ts tests/server/enhance-token-and-infra.test.ts; git commit -m "feat(api): add lazy data loaders, shared Upstash REST helper, Zero-PII telemetry, and HMAC enhanceToken"`

---

### Task 2: Closed Tokenized Entity Handle Catalog & Verifier v2 (`readingEntityCatalog.ts`, `readingVerifierV2.ts`)

**Files:**
- Create: `api/_lib/readingEntityCatalog.ts`
- Create: `api/_lib/readingVerifierV2.ts`
- Create: `tests/server/reading-verifier-v2.test.ts`

- [ ] **Step 1: Write failing adversarial & positive unit tests (`tests/server/reading-verifier-v2.test.ts`)**
  - **Positive natural Vietnamese prose (previously rejected 70–90% by old regex!):** Pass valid `ReadingDraftV2` containing everyday Vietnamese phrases (`"bình lặng"`, `"bước đi chắc chắn hơn"`, `"không thay thế việc chẩn đoán"`, `"trong khi Tử Vi nhấn mạnh..."`, `"đối chiếu Bát Tự..."`) with valid handles `[[S1]]`, `[[B_S1]]`, `[[P1]]`, `[[R1]]`, `[[BZ1]]` → assert `ok: true` and exact deterministic hydration!
  - **Adversarial hallucinations (MUST REJECT):**
    1. Unknown handle `[[S99]]`.
    2. Bare un-tokenized major star (`"Thái Âm"` written directly instead of `[[S1]]`).
    3. Bare un-tokenized auxiliary star (`"Lộc Tồn"`, `"Kình Dương"`, `"Địa Không"`, `"Hóa Lộc"`, `"Hóa Kỵ"`, `"Tuần"`, `"Triệt"` — closes the critical blind spot of Verifier v1!).
    4. Bare un-tokenized palace or branch (`"cung Tài Bạch"`, `"chi Ngọ"`).
    5. Borrowed-star promotion (`"[[B_S1]] đóng tại [[P1]]"` or `"cư tại"` next to `[[B_S*]]`).
    6. Polarity mismatch (`declaredPolarity: 'cung_huong'` when `packet.crossCheck.verdict === 'khac_huong'`).
    7. Medical diagnosis, missing classical sources (`III.3.2.16–18`), blocked sections (`II.11.*`, `II.13.3.46`), fatalistic absolutes (`"chắc chắn ly hôn"`, `"100%"`, `"đoản mệnh"`), prompt injection echoes.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/reading-verifier-v2.test.ts`
- [ ] **Step 3: Implement `readingEntityCatalog.ts` and `readingVerifierV2.ts`**
  - Cover all **14 major stars + ~30 core auxiliary/ring stars + 4 Tứ Hóa + Tuần Trung/Triệt Lộ + 12 palaces + 12 Earthly Branches** in both catalog builder and bare-entity scanner.
  - Keep deterministic hydration strictly server-owned; server also attaches deterministic `placementVi`, `flipConditionVi`, `citedRuleIds`, `citedSourceIds`.
- [ ] **Step 4: Run verifier tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/reading-verifier-v2.test.ts`
- [ ] **Step 5: Commit Tokenized Entity Handles & Verifier v2**
  - Command: `git add api/_lib/readingEntityCatalog.ts api/_lib/readingVerifierV2.ts tests/server/reading-verifier-v2.test.ts; git commit -m "feat(verifier): implement Tokenized Entity Handles and 4-step Verifier v2 covering major, auxiliary, Sihua, and Tuan-Triet"`

---

### Task 3: Gemini 2.5 Flash Client & Versioned Upstash Cache + Daily Budget Circuit Breaker

**Files:**
- Create: `api/_lib/geminiReadingClient.ts`
- Create: `api/_lib/readingCache.ts`
- Create: `tests/server/reading-cache-and-budget.test.ts`

- [ ] **Step 1: Write failing unit tests (`tests/server/reading-cache-and-budget.test.ts`)**
  - Test guard: assert `GeminiReadingClient` NEVER makes a network call when `process.env.VITEST` or `NODE_ENV === 'test'` is active unless explicitly using an injected mock `fetch`.
  - Gemini request shape: verify `gemini-2.5-flash:generateContent`, `thinkingConfig: { thinkingBudget: 0 }`, `responseMimeType: 'application/json'`, strict `responseSchema` matching `ReadingDraftV2`, `8_000 ms` AbortController timeout, and Zero-PII payload check.
  - Cache key & TTL: verify `vm:read:v2:${RULE_VER}:${PROMPT_VER}:${topic}:${packetHash}` with `EX 2592000` (30 days); verify cache hit bypasses Gemini and returns `cacheStatus: 'hit'`.
  - Budget circuit breaker: verify `vm:llm:daily:${YYYY-MM-DD}` increments on cache miss and fails closed (`fallbackReason: 'quota_exceeded'`) once count exceeds `DAILY_LLM_CALL_LIMIT` (default `500`), without calling Gemini.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/reading-cache-and-budget.test.ts`
- [ ] **Step 3: Implement `geminiReadingClient.ts` and `readingCache.ts`**
  - Wire directly through `api/_lib/upstashRest.ts`.
- [ ] **Step 4: Run tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/reading-cache-and-budget.test.ts`
- [ ] **Step 5: Commit Gemini client & cache/budget layer**
  - Command: `git add api/_lib/geminiReadingClient.ts api/_lib/readingCache.ts tests/server/reading-cache-and-budget.test.ts; git commit -m "feat(ai): add Gemini 2.5 Flash ReadingDraftV2 client, versioned Upstash cache, and daily budget circuit breaker"`

---

### Task 4: Wire `readingAgent.ts` 2-Tier Pipeline & Delete Dead Code (`deepRead.ts`, RAGFlow stub)

**Files:**
- Modify: `api/_lib/readingAgent.ts`
- Delete: `api/_lib/deepRead.ts`
- Modify: `api/_lib/readingSourceRetriever.ts` (remove unused `createRagflowSourceRetriever` stub)
- Modify: `tests/server/deep_read_and_synthesis.test.ts` (replace legacy `deepRead.ts` assertions with `PR A2` verified enhancement assertions)

- [ ] **Step 1: Write/update failing synthesis orchestration tests**
  - Verify flow: `cache hit -> return cached hydrated draft` | `cache miss + budget ok -> Gemini -> Verifier v2 -> cache set -> return` | `timeout / schema_invalid / verification_failed / quota_exceeded -> fallback cleanly to PR A1 deterministic reading with exact fallbackReason`.
  - Verify `api/_lib/deepRead.ts` and `createRagflowSourceRetriever` are removed with 0 dangling imports.
- [ ] **Step 2: Run affected tests to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/deep_read_and_synthesis.test.ts tests/server/grounded-reading-6ch.test.ts`
- [ ] **Step 3: Update `readingAgent.ts`, delete `deepRead.ts`, clean `readingSourceRetriever.ts`**
- [ ] **Step 4: Run server tests & typecheck to verify GREEN**
  - Command: `pnpm run typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run test:server`
- [ ] **Step 5: Commit pipeline wiring & dead-code removal**
  - Command: `git add api/_lib tests/server/deep_read_and_synthesis.test.ts; git commit -m "refactor(ai): wire 2-tier verified synthesis in readingAgent and remove dead deepRead and RAGFlow stub"`

---

### Task 5: Reuse `api/chart/bundle.ts` & `api/expert/[action].ts` (`0` New Vercel Functions)

**Files:**
- Modify: `api/chart/bundle.ts` (attach `X-Request-Id`, telemetry log, mint `enhanceToken` + `aiEnhancementAvailable` when `ENABLE_LIVE_READING_LLM === 'true'`)
- Modify: `api/expert/[action].ts` (remove dead `deep-read` branch; upgrade `reading-agent` to verify `enhanceToken` + `packetHash`, use lazy loaders without loading `kb/vanmenh_rules.json`, emit `X-Request-Id` + telemetry)
- Modify: `tests/server/api-handlers.test.ts`

- [ ] **Step 1: Write failing endpoint integration tests in `tests/server/api-handlers.test.ts`**
  - Verify `POST /api/chart/bundle` returns `X-Request-Id`, `aiEnhancementAvailable: false` when flag is off, and valid `enhanceToken` when flag is on (mocked client).
  - Verify `POST /api/expert/reading-agent` rejects invalid/expired/mismatched `enhanceToken` with `401/403`, accepts valid token without Turnstile re-challenge, succeeds without loading `kb/vanmenh_rules.json`, and returns `X-Request-Id`.
  - Verify `POST /api/expert/deep-read` returns `404`.
  - Assert file count directly under `api/` stays `<= 12`.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/api-handlers.test.ts`
- [ ] **Step 3: Implement endpoint updates in `api/chart/bundle.ts` and `api/expert/[action].ts`**
- [ ] **Step 4: Re-run API tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/api-handlers.test.ts`
- [ ] **Step 5: Commit API endpoint wiring**
  - Command: `git add api/chart/bundle.ts api/expert/[action].ts tests/server/api-handlers.test.ts; git commit -m "feat(api): mint HMAC enhanceToken in chart/bundle and wire verified reading-agent upgrade in expert/[action]"`

---

### Task 6: Non-Jumping Opt-In AI Upgrade UI (`PlainReadingView.tsx`)

*(Activate `frontend-a11y` for accessible disclosure/live-region semantics.)*

**Files:**
- Modify: `apps/web/src/types/viewModels.ts` (`enhanceToken?: string`, `aiEnhancementAvailable?: boolean`)
- Modify: `apps/web/src/lib/apiClient.ts` (`requestChapterAiEnhancement`)
- Modify: `apps/web/src/components/plain-reading/PlainReadingView.tsx` & `plainReading.css`
- Modify: Web tests for `PlainReadingView`

- [ ] **Step 1: Write failing Web unit tests for opt-in non-jumping AI upgrade**
  - When `aiEnhancementAvailable` is `false`: no AI button renders; deterministic prose untouched.
  - When `aiEnhancementAvailable` is `true`: eligible chapter renders opt-in button `"Diễn giải sâu bằng AI"`; clicking calls `POST /api/expert/reading-agent` with `enhanceToken`; on success renders additive `"Bản diễn giải AI (đã kiểm chứng)"` panel **while keeping deterministic paragraphs intact in the DOM (zero overwrite/mid-read replacement)**; on error/fallback shows concise polite status without erasing deterministic reading.
- [ ] **Step 2: Run Web tests to verify RED**
  - Command: `pnpm --filter @vanmenh/web test`
- [ ] **Step 3: Implement additive opt-in UI in `PlainReadingView.tsx`, `plainReading.css`, `apiClient.ts`, `viewModels.ts`**
- [ ] **Step 4: Run Web tests + Playwright E2E + Axe to verify GREEN**
  - Command: `pnpm --filter @vanmenh/web test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run test:e2e; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run test:qa-sweep`
- [ ] **Step 5: Commit opt-in AI UI**
  - Command: `git add apps/web; git commit -m "feat(web): add opt-in non-jumping per-chapter AI enhancement panel"`

---

### Task 7: Empirical 20-Chart Canary Evaluation Script, Blind QA & CodeRabbit CLI

**Files:**
- Create: `scripts/eval-gemini-reading-v2.mjs` (runs 20 synthetic benchmark charts + adversarial suite against live `Gemini 2.5 Flash` ONLY when invoked manually with `GEMINI_API_KEY` + `--live`)
- Modify: `docs/project/HANDOFF.md`, `docs/project/TASKS.csv`, `docs/project/CHECKS.csv`

- [ ] **Step 1: Build `scripts/eval-gemini-reading-v2.mjs` (with `--dry-run` mode verified offline)**
  - Outputs pass rate (`>= 90%` required), hallucination count (`0` required across major/auxiliary/Sihua/Tuần–Triệt/palace), P50/P95 latency, and per-violation breakdown.
- [ ] **Step 2: Run full Blind QA (`qa-blind`) on final commit**
  - `pnpm run validate:data`
  - `pnpm run typecheck`
  - `pnpm run build` (`index-*.js < 280,000 B`, `0 .map`)
  - `pnpm run test` (100% pass, `0` live API calls in tests)
  - `pnpm run test:guardrails`, `pnpm run project:test`, `pnpm run test:e2e`, `pnpm run test:qa-sweep`
  - `coderabbit review --plain --base main` (0 Critical/Major)
- [ ] **Step 3: Sync project trackers & open PR A2 (Dark Launch: `ENABLE_LIVE_READING_LLM=false`)**
  - Command: `pnpm run project:snapshot; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run project:check`
  - After merge/preview deploy, run `node scripts/eval-gemini-reading-v2.mjs --live` with author's `GEMINI_API_KEY`; ONLY flip `ENABLE_LIVE_READING_LLM=true` on Vercel once `passRate >= 90%` and `hallucinations === 0`.

---

## Copy-Paste Kickoff Prompt for Session 2 (Local Worktree + Swarm — After PR A1 Merges)

```text
/swarm Triển khai PR A2 theo đúng kế hoạch tại docs/superpowers/plans/2026-12-16-pr-a2-verified-llm-and-observability.md (thiết kế gốc tại docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md). Tạo nhánh mới từ main (sau khi PR A1 đã merge) trên worktree riêng, giữ <= 12 Vercel functions và 0 gói npm mới. Điều phối 1 Orchestrator + worker cô lập (verifier-llm, api-web-optin) + 1 QA mù độc lập (qa-blind). Dùng bộ skill tối giản: TDD + verification-before-completion + CodeRabbit CLI (+ frontend-a11y cho khung AI tùy chọn). Giữ mặc định ENABLE_LIVE_READING_LLM=false (dark launch) và tạo sẵn script đánh giá thực nghiệm 20 lá số (ngưỡng >= 90% pass rate, 0 bịa sao) trước khi mở PR A2.
```
