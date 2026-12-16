# PR A1 Implementation Plan: `ADR-001` + Single Source of Truth + Web Reading v2 (Live v1 Gate)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `/swarm` (1 Orchestrator + isolated `workspace: "share"` workers + 1 blind QA verifier) with `test-driven-development` and `verification-before-completion`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the Live v1 production release of Vận Mệnh Web by freezing `ADR-001` shared contracts, moving all reading rules into a 4-tier acyclic server-only `shared/engine/`, deleting ~616 KB of duplicated browser rule engines, cutting `/api/chart/bundle` payload from ~773 KB to `<= 250 KB`, rewriting all 42 Wave 3 rules into natural Vietnamese, un-gating independent Bát Tự (zero empty `Tình cảm`), composing cohesive 6-chapter Style A readings (150–250 words/chapter, 1 provenance drawer/chapter), and pruning Web UI to exactly 7 core surfaces.

**Architecture:** Strict 4-tier acyclic DAG (`shared/contracts/` `< 5 KB` browser-safe → `shared/engine/helpers/` → `shared/engine/rules/` → `shared/engine/composer/`) producing `ReadingDocumentV2` on the server (`POST /api/chart/bundle`, `0` new Vercel functions). Browser `PlainReadingView`, `DateReading`, `PalaceEditorialSheet`, and `PrintFullDossier` become thin renderers over `bundle.readingDocument` with zero imports from `shared/engine/`.

**Tech Stack:** TypeScript 5.7, React 19, Vite, Tailwind CSS, Vitest 4, Playwright + Axe, Node 22, pnpm 10, Vercel Serverless (`<= 12` functions), PowerShell 5.1.

**Source Design Doc:** `docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md` (Design Doc A — `ADR-001` & `PR A1`)

---

## Session & Execution Setup (Locked Decisions)

- **Worktree & Branch:** Create a dedicated new branch & worktree from `b7f79ae` (or `main` after PR #25 is merged) — e.g. `nguyenthanhthe/pr-a1-web-reading-v2` at `C:/Users/Admin/orca/workspaces/vanmenh/pr-a1-web-reading-v2`. **NEVER** touch `E:/tuvi-master/vanmenh` and **NEVER** push onto open PR #25 (`nguyenthanhthe/ui20-source-comparison`).
- **Minimal Skill Playbook (Session 1):**
  - Orchestration & Quality: `/swarm` + `test-driven-development` + `verification-before-completion` + **CodeRabbit CLI** (silent infra: `agy-fast`, `context-mode`, `agentmemory`).
  - Domain on-demand: `tuvi-master` (when rewriting Wave 3 prose in Task 3 to preserve exact classical sourcing), `frontend-design-direction` + `frontend-a11y` (when polishing `PlainReadingView.tsx` & `StudioShell.tsx` in Tasks 6–7).
- **Swarm Worker Partition (Zero File Overlap):**
  - **Coordinator (Orchestrator):** Owns Task 1 (`ADR-001` contracts + commit), final integration merges, `HANDOFF.md`/`TASKS.csv`/`CHECKS.csv` snapshot, and Vercel Preview push.
  - **Worker `engine-rules` (`workspace: "share"`):** Owns Tasks 2–3 (`shared/engine/helpers/*`, `shared/engine/rules/*`, Wave 3 42-rule Vietnamese rewrite, `fivePalacesRules.ts` migration, server rule unit tests).
  - **Worker `composer-api` (`workspace: "share"`):** Starts after Worker `engine-rules` lands or runs on `ADR-001` contracts for Tasks 4–5 (`shared/engine/composer/*`, independent Bát Tự un-gate, `discourseComposer.ts`, `readingDocumentBuilder.ts`, `api/_lib/bundle.ts` payload diet `<= 250 KB`, `api/chart/bundle.ts`).
  - **Worker `web-ui` (`workspace: "share"`):** Owns Tasks 6–7 (`apps/web/src/*` — delete 19 duplicated `plain-reading/*.ts` files, thin `PlainReadingView.tsx` Style A renderer, migrate 7 consumer components, prune UI to 7 core surfaces, update `mockBundle.ts` & 5 `candidate-time-*.json` fixtures, update Web unit & E2E tests).
  - **Worker `qa-blind` (`workspace: "inherit"`, read-only verifier, NEVER writes feature code):** Owns Task 8 (full 8-gate blind QA: `validate:data`, `typecheck`, `build` + `< 280 KB` + `0 .map`, `bundle-security.test.ts`, full `pnpm run test`, `test:e2e` + `test:qa-sweep` 4-viewport Axe, CodeRabbit CLI scan, `project:check`).

---

### Task 1: Freeze `ADR-001` Shared Contracts & Architecture Boundary (`shared/contracts/`)

**Files:**
- Create: `shared/contracts/groundedReadingTypes.ts`
- Create: `shared/contracts/readingDocument.ts`
- Create: `shared/contracts/birthInput.ts`
- Create: `shared/contracts/corpusRegistry.ts`
- Create: `shared/contracts/index.ts`
- Create: `docs/architecture/ADR-001-reading-and-mcp-contracts.md`
- Modify: `shared/groundedReadingTypes.ts` (thin re-export from `shared/contracts/groundedReadingTypes.ts`)
- Create: `tests/server/contracts-boundary.test.ts`

- [ ] **Step 1: Write failing architecture-boundary test (`tests/server/contracts-boundary.test.ts`)**
  - Assert that `shared/contracts/*` has zero runtime imports from `shared/engine/`, `api/`, or `sovana-*`, and that `apps/web/src/` has zero imports from `shared/engine/` (initially fails until contracts & boundary exist).
  - Assert `CORPUS_BLOCKED_PATTERNS` blocks `II.11.*`, `II.13.3.46`, `III.3.2.16–18`, and `VM-*`.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/contracts-boundary.test.ts`
- [ ] **Step 3: Create the 5 files under `shared/contracts/` and `docs/architecture/ADR-001-reading-and-mcp-contracts.md`**
  - Define `ReadingDocumentV2`, `HeroSummaryV2`, `ChapterDocumentV2`, `ChapterBaziBlockV2`, `ChapterProvenanceDrawerV2`, `DateReadingV2`, `PalaceReadingDetailV2`, `TanBienBirthContextV2`.
  - Define `ReadingDraftV2` (`schemaVersion: '2.0.0'`), `EntityHandleEntry`, `EnhanceTokenClaims`.
  - Define `BirthInputV2` + legacy alias union shared with `PR B`.
  - Define `vanmenh://excerpts/{id}` and `vanmenh://rules/{id}` URI builders and blocked-ID guard.
  - Convert `shared/groundedReadingTypes.ts` into a thin re-export of `shared/contracts/groundedReadingTypes.ts`.
- [ ] **Step 4: Run test & typecheck to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/contracts-boundary.test.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run typecheck`
- [ ] **Step 5: Commit `ADR-001`**
  - Command: `git add shared/contracts shared/groundedReadingTypes.ts docs/architecture/ADR-001-reading-and-mcp-contracts.md tests/server/contracts-boundary.test.ts; git commit -m "feat(contracts): freeze ADR-001 shared contracts for ReadingDocumentV2, ReadingDraftV2, BirthInputV2, and vanmenh URIs"`

---

### Task 2: Break 4-Way Circular Import into Acyclic `shared/engine/` Tiers 1–2 & Move `fivePalaces`

**Files:**
- Create: `shared/engine/helpers/palaceHelpers.ts`
- Create: `shared/engine/helpers/baziHelpers.ts`
- Create: `shared/engine/rules/pairReadings.ts`
- Create: `shared/engine/rules/auxiliaryRules.ts`
- Create: `shared/engine/rules/relationship.ts`
- Create: `shared/engine/rules/palaceContext.ts`
- Create: `shared/engine/rules/tanBienExpandedRules.ts`
- Create: `shared/engine/rules/baziZbzqEvaluators.ts`
- Create: `shared/engine/rules/fivePalacesRules.ts` (moved from `apps/web/src/components/plain-reading/fivePalacesSourceReadings.ts`)
- Modify: `shared/*.ts` (thin server-only re-exports temporarily if existing server tests import them; zero circular edges)
- Create: `tests/server/shared-engine-acyclic.test.ts`

- [ ] **Step 1: Write failing DAG acyclicity test (`tests/server/shared-engine-acyclic.test.ts`)**
  - Parse static `import` edges across `shared/contracts/` and `shared/engine/` via regex/TS AST and assert:
    - `0` cycles across all `shared/` files.
    - Tier 0 (`contracts`) imports nothing outside `contracts`.
    - Tier 1 (`helpers`) imports only Tier 0.
    - Tier 2 (`rules`) imports only Tier 0 + Tier 1 (`0` cross-rule imports).
    - `fivePalacesRules.ts` evaluates all 5 non-default palaces (`Phụ Mẫu`, `Huynh Đệ`, `Tử Tức`, `Nô Bộc`, `Thiên Di`) identically to prior snapshots.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/shared-engine-acyclic.test.ts`
- [ ] **Step 3: Extract helpers & relocate Tier 2 rule modules**
  - Move star/branch/brightness/Tuần–Triệt/Tam Hợp/Xung Chiếu predicates out of `shared/topicEvidenceCore.ts` into `shared/engine/helpers/palaceHelpers.ts` and `baziHelpers.ts`.
  - Move rule modules into `shared/engine/rules/` importing strictly Tier 0 + Tier 1.
  - Move `fivePalacesSourceReadings.ts` into `shared/engine/rules/fivePalacesRules.ts` returning `PalaceReadingDetailV2`.
- [ ] **Step 4: Run DAG test + existing parity tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/shared-engine-acyclic.test.ts tests/server/tan-bien-100-parity-slice5b.test.ts tests/server/bazi-zbzq-crosscheck-slice4.test.ts`
- [ ] **Step 5: Commit Tier 1–2 extraction**
  - Command: `git add shared tests/server/shared-engine-acyclic.test.ts; git commit -m "refactor(engine): split shared/engine helpers and rules into acyclic DAG and move fivePalaces to server"`

---

### Task 3: Rewrite All 42 Wave 3 Rules into Natural Vietnamese (`tanBienWave3Rules.ts`)

*(Activate `tuvi-master` skill strictly to cross-check classical *Tân Biên* section wording — zero invented meanings, zero modified match predicates.)*

**Files:**
- Create: `shared/engine/rules/tanBienWave3Rules.ts` (rewritten from `shared/tanBienWave3Rules.ts`)
- Modify: `api/_lib/readingSourceExcerptsWave3.ts` (align excerpts & imports to `shared/engine/rules/tanBienWave3Rules.ts`)
- Modify: `tests/server/tan-bien-wave3-rules.test.ts`

- [ ] **Step 1: Add failing prose-hygiene assertions to `tests/server/tan-bien-wave3-rules.test.ts`**
  - Assert that EVERY single one of the 42 Wave 3 rules produces:
    - `0` matches against internal corpus markers: `/L\d{3,4}|sót chữ|đảo cực|tách \d+\.\d+|\(\?\)/i`.
    - Complete grammatical Vietnamese sentences (`meaningVi.length >= 45`, `practicalCueVi.length >= 35`, no bare `"Tham khảo."` fragments).
    - Preserved `section`, `sourceId`, `palace`, `direction`, and match predicate parity across existing test fixtures.
    - No brightness words (`Miếu`/`Vượng`/`Đắc`/`Bình`/`Hãm`) inside `term` (preventing prior `contradictory_brightness` regression).
- [ ] **Step 2: Run Wave 3 test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/tan-bien-wave3-rules.test.ts`
- [ ] **Step 3: Rewrite all 42 rules cleanly in `shared/engine/rules/tanBienWave3Rules.ts` and sync `readingSourceExcerptsWave3.ts`**
  - Keep every match predicate (`palace`, `stars`, `brightness`, `tuan/triet`, `direct vs borrowed`) 100% intact.
  - Replace telegraphic abbreviations with natural, non-fatalistic Vietnamese prose explaining what matches, what changes the reading, and the practical implication.
- [ ] **Step 4: Re-run Wave 3 + grounded 6-chapter tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/tan-bien-wave3-rules.test.ts tests/server/grounded-reading-6ch.test.ts`
- [ ] **Step 5: Commit Wave 3 rewrite**
  - Command: `git add shared/engine/rules/tanBienWave3Rules.ts shared/tanBienWave3Rules.ts api/_lib/readingSourceExcerptsWave3.ts tests/server/tan-bien-wave3-rules.test.ts; git commit -m "content(engine): rewrite all 42 Wave 3 Tan Bien rules into natural Vietnamese with zero internal corpus markers"`

---

### Task 4: Independent Bát Tự Un-gating, Dual Abstention Fix & Deterministic Discourse Composer (`shared/engine/composer/`)

**Files:**
- Create: `shared/engine/composer/topicEvidenceCore.ts` (refactored from `shared/topicEvidenceCore.ts`)
- Create: `shared/engine/composer/topicEvidenceExpandedTopics.ts` (refactored from `shared/topicEvidenceExpandedTopics.ts`)
- Create: `shared/engine/composer/discourseComposer.ts`
- Create: `shared/engine/composer/readingDocumentBuilder.ts`
- Modify: `api/_lib/readingEvidenceBuilder.ts`
- Create: `tests/server/reading-document-v2-composer.test.ts`

- [ ] **Step 1: Write failing composer & 5-scenario behavioral test (`tests/server/reading-document-v2-composer.test.ts`)**
  - **Scenario 1 (Positive full chart):** `ReadingDocumentV2` produces chart-grounded Hero (`headlineVi` reflects actual Mệnh/Thân/brightness/Tuần–Triệt, not static 14-star copy) + 2–3 synced takeaways + 6 chapters, each targeting 150–250 words (~1,000–1,500 words total), each with exactly 1 `provenance` drawer object (`provenance.rules.length`), single `methodologyFooterVi`, and cultural-only non-diagnostic `culturalScopeNoteVi` on `tat-ach`.
  - **Scenario 2 (Single-condition flip):** Flip 1 condition (e.g., brightness `Miếu` → `Hãm` or add `Tuần`/`Triệt` or switch resident → borrowed star) and assert exact chapter sentence that MUST change and unrelated chapter sentences that MUST remain identical.
  - **Scenario 3 (Unknown hour):** `mode === 'date_only'`, populates `dateReading` (3 pillars + `dayOnlyBazi` + `tanBienBirthContext`), emits `0` 12-palace claims or inferred hours.
  - **Scenario 4 (Independent Bát Tự & Non-Nam-Phái):** Chart with `0` matched *Tân Biên* rules on `Phu Thê` (`Tình cảm`) STILL produces non-empty `baziBlock` (`verdict: 'thieu_can_cu'`, non-empty `summaryVi` + `practicalShiftVi` + `baziBasis`) and `abstentionVi === undefined`. Non-Nam-Phái chart (`toan-thu` / `bac-phai-phi-tinh`) displays `siloBoundaryNoteVi` + independent Bát Tự with `0` cross-school *Tân Biên* rule bleed.
  - **Scenario 5 (Dual abstention contradiction guard):** Assert `Bản thân` and `Nghề` NEVER emit `abstentionVi` when Wave 3, cross-palace, or Bát Tự content is present.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/reading-document-v2-composer.test.ts`
- [ ] **Step 3: Implement Tier 3 Composer modules**
  - Un-gate independent Bát Tự evaluation (~30 lines in `topicEvidenceCore.ts`) so `evaluateBaziTopic` always executes when `hourKnown && bazi` exists.
  - Implement `discourseComposer.ts`: cluster favorable (`steady`) vs opposing (`friction`) signals, order direct residency before borrowed/aspect/cross-palace, bridge contrasts into 1 natural `leadParagraphVi`, synthesize 1 concise `practicalImplicationVi` without repeated legal boilerplate, attach independent `baziBlock`, and bundle all rule sources/flip conditions/excerpts into 1 `provenance` drawer payload.
  - Implement `readingDocumentBuilder.ts`: build real chart-grounded Hero + 6 chapters + `dateReading` + `palaceDetailsByBranch` (all 12 palaces incl. `fivePalacesRules`) + `tanBienBirthContext` + `methodologyFooterVi`.
- [ ] **Step 4: Run composer + all server reading tests to verify GREEN**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/reading-document-v2-composer.test.ts tests/server/grounded-reading-6ch.test.ts tests/server/grounded-reading-phu-the.test.ts tests/server/grounded-reading-nghe-mcp.test.ts`
- [ ] **Step 5: Commit Tier 3 Composer**
  - Command: `git add shared/engine/composer api/_lib/readingEvidenceBuilder.ts tests/server/reading-document-v2-composer.test.ts; git commit -m "feat(engine): add Deterministic Discourse Composer, ReadingDocumentV2 builder, and independent Bazi un-gating"`

---

### Task 5: Slim `/api/chart/bundle` Payload (`~773 KB -> <= 250 KB`) & Attach `readingDocument`

**Files:**
- Modify: `api/_lib/validation.ts` (add optional `includeAltSilos?: boolean`, `includeXray?: boolean`, `includeDebugFacts?: boolean`, all defaulting `false`)
- Modify: `api/_lib/bundle.ts`
- Modify: `api/chart/bundle.ts`
- Create: `tests/server/bundle-payload-budget.test.ts`
- Modify: `tests/server/api-handlers.test.ts`

- [ ] **Step 1: Write failing payload-budget test (`tests/server/bundle-payload-budget.test.ts`)**
  - Call `handleChartBundleRequest` on 4 real benchmark charts (including Nam Phái, Toàn Thư, Bắc Phái, unknown hour) with default flags and assert:
    - `Buffer.byteLength(JSON.stringify(resJson), 'utf8') <= 250_000` (250 KB).
    - `resJson.activeSheet` is present; `namPhaiSheet`, `toanThuSheet`, `bacPhaiSheet` are omitted by default and present ONLY when `includeAltSilos: true`.
    - `domainSections` is empty `[]` and `allProvenanceChips` is empty `[]` unless `includeXray: true`.
    - `resJson.readingDocument.schemaVersion === '2.0.0'` is present.
    - Raw `packet.facts` is stripped from default wire `groundedReadings` unless `includeDebugFacts: true`.
    - Total route files directly under `api/` (excluding `api/_lib/`) remains `<= 12`.
- [ ] **Step 2: Run test to verify RED**
  - Command: `pnpm exec vitest run --config vitest.server.config.ts tests/server/bundle-payload-budget.test.ts`
- [ ] **Step 3: Implement bundle diet in `api/_lib/validation.ts`, `api/_lib/bundle.ts`, and `api/chart/bundle.ts`**
  - Keep `activeSheet` intact (preserves 131 call sites); omit 3 unused sibling sheets by default; gate `allProvenanceChips` / `domainSections` behind `includeXray`; attach `readingDocument: ReadingDocumentV2`; strip raw `packet.facts[]` from default browser `groundedReadings`.
- [ ] **Step 4: Run server test suite to verify GREEN**
  - Command: `pnpm run test:server`
- [ ] **Step 5: Commit bundle diet**
  - Command: `git add api/_lib/validation.ts api/_lib/bundle.ts api/chart/bundle.ts tests/server/bundle-payload-budget.test.ts tests/server/api-handlers.test.ts; git commit -m "perf(api): attach ReadingDocumentV2 and shrink /api/chart/bundle payload to <= 250 KB"`

---

### Task 6: Delete ~616 KB Client Rule Engines & Rewrite Thin Reading Modules (`PlainReadingView`, `12 Cung`, `In A4`, `HourSourceCheck`)

*(Activate `frontend-design-direction` and `frontend-a11y` when editing `PlainReadingView.tsx` and `plainReading.css`.)*

**Files:**
- Delete (19 files in `apps/web/src/components/plain-reading/`): `annualFocusReadings.ts`, `annualScopeReading.ts`, `baziCrossCheck.ts`, `careerRelationshipSourceReadings.ts`, `careerSourceComparison.ts`, `continuousReadingChapters.ts`, `fivePalacesSourceReadings.ts`, `groundedNote.ts`, `menhThanReading.ts`, `palaceGuide.ts`, `plainVietnameseTranslator.ts`, `readingCopy.ts`, `relationshipAdvice.ts`, `relationshipSourceComparison.ts`, `reviewedTopicContext.ts`, `selfFocusReadings.ts`, `selfSourceReading.ts`, `wealthSourceReadings.ts`, `LifeCardSheet.tsx`
- Modify: `apps/web/src/components/plain-reading/PlainReadingView.tsx`, `plainReading.css`, `candidateBirthTimeComparison.ts`, `index.ts`
- Modify: `apps/web/src/types/viewModels.ts`, `apps/web/src/lib/apiClient.ts`
- Modify: `apps/web/src/components/studio/PalaceDetailContent.tsx`, `apps/web/src/components/palace-editorial/DualLayerPalaceSheet.tsx`, `apps/web/src/components/PalaceEditorialSheet.tsx`, `apps/web/src/components/PrintFullDossier.tsx`, `apps/web/src/components/HourSourceCheck.tsx`, `apps/web/src/components/expert/ReadingGuide.tsx`, `apps/web/src/lib/hanVietGlossary.ts`
- Modify: `apps/web/tests/fixtures/mockBundle.ts`, `apps/web/tests/fixtures/candidate-time-*.json`

- [ ] **Step 1: Update `mockBundle.ts` & 5 `candidate-time-*.json` fixtures to carry `readingDocument: ReadingDocumentV2`**
  - Generate fixture `readingDocument` payloads deterministically from `shared/engine/composer/readingDocumentBuilder.ts` (zero hand-crafted fake charts).
- [ ] **Step 2: Write/update failing Web reading component tests**
  - Assert `PlainReadingView`:
    - Renders chart-grounded Hero + 2–3 takeaways + 6-chapter quick jump nav + 6 continuous chapters.
    - Renders **exactly 1 `<details>`** provenance drawer per chapter (`<= 6` total across all 6 chapters, down from 20–26).
    - Renders exactly 1 methodology footer note + cultural-only note on `Tật Ách`.
    - Renders `DateReading` from `readingDocument.dateReading` with 0 inferred palaces when `mode === 'date_only'`.
  - Migrate pure rule-logic unit tests that previously imported deleted `apps/web/src/components/plain-reading/*.ts` files over to `tests/server/` targeting `shared/engine/` (preserve 100% rule regression coverage).
- [ ] **Step 3: Delete the 19 duplicated client rule files & implement thin renderers**
  - Rewrite `PlainReadingView.tsx` + `plainReading.css` consuming strictly `bundle.readingDocument` (importing types ONLY from `shared/contracts/`).
  - Update `PalaceDetailContent.tsx`, `DualLayerPalaceSheet.tsx`, `PalaceEditorialSheet.tsx`, `PrintFullDossier.tsx`, `HourSourceCheck.tsx`, `ReadingGuide.tsx`, `hanVietGlossary.ts` to consume `bundle.readingDocument.palaceDetailsByBranch` and pure `activeSheet` data.
  - Keep `candidateBirthTimeComparison.ts` as a tiny pure diff helper comparing `activeSheet` stars/palaces between two candidate hours (zero rule engine imports).
- [ ] **Step 4: Run Web unit tests, typecheck, and `bundle-security.test.ts` to verify GREEN**
  - Command: `pnpm run typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm --filter @vanmenh/web test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm exec vitest run --config vitest.server.config.ts tests/server/bundle-security.test.ts tests/server/contracts-boundary.test.ts`
- [ ] **Step 5: Commit client engine deletion & thin reading UI**
  - Command: `git add apps/web tests/server; git commit -m "refactor(web): delete duplicated client rule engines and render ReadingDocumentV2 Style A across all 4 reading modules"`

---

### Task 7: Prune Web v1 to Exactly 7 Core Surfaces & Update E2E Suites

**Files:**
- Modify: `apps/web/src/components/studio/StudioShell.tsx`
- Modify: `apps/web/src/east/EastStudioWorkspace.tsx`
- Modify: `apps/web/src/east/EastApp.tsx`
- Modify: `apps/web/src/components/expert/ExtendedToolsTab.tsx`
- Modify: `apps/web/src/components/BaziLiuyaoPanel.tsx`
- Modify: `apps/web/src/components/PalaceEditorialSheet.tsx`
- Modify: `apps/web/src/lib/urlState.ts`
- Modify: Web UI & E2E tests (`apps/web/tests/**`)

- [ ] **Step 1: Write failing surface-hygiene tests**
  - Assert visible Web v1 navigation & tools expose strictly the 7 core surfaces: `Luận giải` (`6 chương` + `DateReading`), `12 Cung` (`+ In A4`), `Bát Tự` (without Lục Hào UI), `Hợp bàn`, `Khảo giờ`, `Hồ sơ + Từ điển Hán-Việt`, `/agents`.
  - Assert hidden legacy controls do NOT render in default Web v1 DOM: `Chọn Ngày Tốt`, `Gieo quẻ Lục Hào`, `Hỏi Chuyên Gia`, `6 Chương Sâu` (`LiveReadingInspector`), `Audio` button, `Poster PNG`, `Chia sẻ link`, `Copy AI Master Prompt`, public `Scholarly X-Ray` button (`?xray=1` still works for dev).
  - Assert legacy URLs (`?tab=chon-ngay`, `?tab=hoi-chuyen-gia`) redirect safely to `Luận giải` without error.
  - Assert `/en/west` lazy route remains intact with `0 KB` added to East entry chunk.
- [ ] **Step 2: Run Web tests to verify RED**
  - Command: `pnpm --filter @vanmenh/web test`
- [ ] **Step 3: Apply clean 7-surface pruning across Shell, Workspace, ExtendedToolsTab, BaziLiuyaoPanel, PalaceEditorialSheet, and `urlState.ts`**
  - Keep backend endpoints (`trach-nhat`, `liuyao`) intact for MCP (`PR B`).
  - Document any updated legacy E2E expectations for intentionally hidden surfaces clearly in test comments & PR description (never weaken accessibility, reading accuracy, or bundle security checks).
- [ ] **Step 4: Run Web unit tests + Playwright E2E + Axe 4-viewport sweep to verify GREEN**
  - Command: `pnpm --filter @vanmenh/web test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run test:e2e; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run test:qa-sweep`
- [ ] **Step 5: Commit Web v1 surface pruning**
  - Command: `git add apps/web; git commit -m "feat(web): prune Web v1 UI to 7 core surfaces and decouple Bazi from Liuyao on web"`

---

### Task 8: Blind QA Verification, CodeRabbit CLI, Tracker Sync & Real-Phone Live v1 Release Gate

*(Executed by blind `qa-blind` worker who wrote zero feature code, followed by Coordinator tracker sync & Vercel Preview.)*

**Files:**
- Modify: `docs/project/HANDOFF.md`, `docs/project/TASKS.csv`, `docs/project/CHECKS.csv` (regenerated snapshot)

- [ ] **Step 1: Run all 8 automated blind QA gates on the final commit**
  1. `pnpm run validate:data`
  2. `pnpm run typecheck`
  3. `pnpm run build` → verify `apps/web/dist/assets/index-*.js < 280,000 B`, `0 .map`, `0` chunks from `shared/engine/`.
  4. `pnpm run test` (Web + Differential + Server `100% pass, 0 fail`).
  5. `pnpm run test:guardrails` & `pnpm run project:test`.
  6. `pnpm run test:e2e` & `pnpm run test:qa-sweep` (4 viewports: `1440x900`, `1280x800`, `390x844`, `360x800`: `0` Critical/Serious Axe, `0` horizontal overflow, `0` console errors).
  7. Verify route file count under `api/` `<= 12` and default `/api/chart/bundle` response size `<= 250 KB`.
  8. Capture before/after prose comparison on 2 synthetic test charts (showing Wave 3 natural Vietnamese, 1 provenance drawer/chapter, independent Bát Tự on `Tình cảm`).
- [ ] **Step 2: Run CodeRabbit CLI across the full `PR A1` diff and close all Critical/Major findings**
  - Command: `coderabbit review --plain --base b7f79ae` (or target base branch)
- [ ] **Step 3: Update trackers & run snapshot/check**
  - Update `docs/project/HANDOFF.md`, `TASKS.csv`, `CHECKS.csv`.
  - Command: `pnpm run project:snapshot; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; pnpm run project:check`
- [ ] **Step 4: Push branch, open PR A1, and run Real-Phone Vercel Preview Verification before Live v1**
  - Verify Turnstile Preview hostname allowlist before testing on real mobile phone.
  - Walk CUJ 1–5 on real mobile device (known hour 6 chapters, unknown hour DateReading + Khảo giờ, 12 Cung + In A4, Bát Tự + Hợp bàn, silo switch Toàn Thư/Bắc Phái).
  - **STOP and await explicit user confirmation before merging PR A1 to `main` (Live v1).**

---

## Copy-Paste Kickoff Prompt for Session 1 (Local Worktree + Swarm)

```text
/swarm Triển khai ADR-001 + PR A1 theo đúng kế hoạch đã duyệt tại C:/Users/Admin/orca/workspaces/vanmenh/ui20-source-comparison/docs/superpowers/plans/2026-12-16-pr-a1-web-reading-v2-single-source.md (thiết kế gốc tại docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md). Tạo nhánh mới từ b7f79ae trên worktree riêng, không chạm E:/tuvi-master/vanmenh và không push lên PR #25. Điều phối 1 Orchestrator + các worker cô lập (engine-rules, composer-api, web-ui) + 1 QA mù độc lập (qa-blind). Dùng đúng bộ skill tối giản: TDD + verification-before-completion + CodeRabbit CLI (và chỉ bật tuvi-master khi viết lại Wave 3, frontend-design-direction + frontend-a11y khi sửa UI). Dừng sau khi QA mù 8/8 xanh và đẩy Vercel Preview để tôi kiểm trên điện thoại thật trước khi merge Live v1.
```
