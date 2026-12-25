# Reading Narrative & Focused Chapter Reader Redesign (v3) Implementation Plan

> **For agentic workers:** Execute Lane A (`opencode`) and Lane B (`copilot`) in parallel Orca worktrees branched from `feat/reading-narrative-ux-v3`, then merge, cross-review, run full automated tests + MuMu Android & PC localhost Visual QA, and deploy CF Worker + Vercel Production.

**Goal:** Transform Vận Mệnh's Reading tab from a dense 15-minute vertical coordinate list into a crisp, warm, chart-grounded Focused Chapter Reader backed by a lean additive `ReadingDocumentV2` contract and hardened CF Worker `/ai/chat` SSE streaming.

**Architecture:** Tier-0 additive contract locked in `shared/contracts/readingDocument.ts`. Lane A (`opencode`) upgrades the deterministic composer (`readingDocumentBuilder.ts`, `discourseComposer.ts`), fixes the `UNKNOWN`-hour sanitizer bug, and hardens `workers/vanmenh-ai/src/index.ts`. Lane B (`copilot`) builds the Focused Chapter Reader (`PlainReadingView.tsx`, `plainReading.css`), upgrades the single `ChapterAiEnhancementPanel.tsx` to stream via `/ai/chat`, updates `ReadingAudioPlayer.tsx`, `aiChartEvidence.ts`, `floatingChatBus.ts`, `FloatingAiChatWidget.tsx`, and `mumu-adb-smoke.mjs`.

**Tech Stack:** TypeScript 5.7, React 19, Vite, Tailwind CSS, Vitest, Cloudflare Workers AI (SSE), Playwright, MuMu Android ADB, `axe-core`.

**Spec:** `docs/superpowers/specs/2026-12-25-reading-narrative-ux-redesign.md`

## Global Constraints
- `bundle-payload-budget.test.ts`: `<= 250,000` raw UTF-8 bytes (current peak `201,858` bytes); `<= 12` Vercel API routes.
- `audit-live.mjs`: initial JS `<= 280,000` bytes, 0 `.map`, 0 emojis, 0 forbidden jargon, `>= 43.5px` touch targets, 0 overflow (360/390/1280px), 0 critical/serious Axe violations.
- Chrome 110 CSS fallback before every `color-mix()`.
- Zero PII; zero `/100` Zi Wei scores; zero medical diagnosis / gambling / fatalism; zero `"nên làm"` / `"nên tránh"` phrases in `ReadingDocumentV2`.
- Keep `headlineVi` and `chartBasisMetaVi` containing `menh.branchVi`, `ch.sections` having `['core','interactions','timing']`, and `ch.wordCount === computeChapterWordCount(...)`.
- 3-school isolation (`nam-phai`, `toan-thu`, `bac-phai-phi-tinh`) and strict `UNKNOWN`-hour 3-pillar integrity (never claim `"vị trí sao"`).
- CodeRabbit expired: use Cross-Agent Peer Review (`opencode` ↔ `copilot`).

## Review Focus
1. `UNKNOWN`-hour `DateReading`: sanitizer MUST NOT rewrite `"dữ kiện"` → `"vị trí sao"`, and zero 12-palace/star claims may appear.
2. Vô Chính Diệu charts: `storyLeadVi` openings must stay concise (target <= 38 words per opening sentence, no nested parenthetical qualifiers).
3. `bundle-payload-budget.test.ts`: verify all 10 benchmark charts remain strictly `<= 250,000` UTF-8 bytes after adding `verdictHeadlineVi`, `quickFacts`, `themeTitleVi`, `storyLeadVi`, `followUpQuestionsVi`.
4. CF Worker SSE & Turnstile: `getTurnstileToken` outside 22s fetch timeout; total probe budget `<= 18s`; `15s` post-probe chunk read deadline; client-side Map cache keyed by `(chartHash, chapterId, readingMode)`; clean Vietnamese fallback on `403`/`429`/`503`/abort without hiding deterministic prose.
5. `PlainReadingView` bold rendering & TTS: safe React `<strong>` rendering wrapped with `GlossaryText` (zero raw `**` asterisks, zero `dangerouslySetInnerHTML`); `ReadingAudioPlayer` strips markdown and `computeReadingContentFingerprint` hashes all new fields.

---

### Lane A — `opencode` (Worktree `reading-engine-worker`)
**Files:**
- Modify: `shared/engine/composer/readingDocumentBuilder.ts`
- Modify: `shared/engine/composer/discourseComposer.ts`
- Modify: `workers/vanmenh-ai/src/index.ts`
- Modify: `scripts/verify-ai-mcp-guardrails.mjs`
- Create: `tests/server/reading-narrative-v3.test.ts`

**Tasks:**
- [ ] **A1 (TDD): Write `tests/server/reading-narrative-v3.test.ts`** verifying:
  - `UNKNOWN`-hour `DateReading` contains zero `"vị trí sao"`, clean plain headline/subtitle, and 3 pillars only.
  - Full charts across all 3 silos (`nam-phai`, `toan-thu`, `bac-phai-phi-tinh`, plus a VCD Mệnh chart) populate `hero.verdictHeadlineVi` (non-empty, not starting with `"Mệnh tại"`), `hero.quickFacts` (3–4 plain items), and per-chapter `themeTitleVi`, `storyLeadVi` (2–3 crisp paragraphs, zero `"nên làm"`/`"nên tránh"`, concise VCD openings), and `followUpQuestionsVi` (2–3 questions).
  - Silo isolation preserved (`toan-thu` uses `Đại Hạn`, `bac-phai-phi-tinh` uses `Đại Vận`/`Lai Nhân Cung`, zero cross-bleed).
  - `tat-ach` keeps non-medical boundary visible before any lifestyle reflection.
  - CF Worker exports/handlers: `ALLOWED_FOCUS_TOPICS` contains all 5 legacy + 6 `READING_CHAPTER_FOCUS_TOPICS`, cache key bumped to `v: 6`, `probeAiStreamForVisibleText` respects bounded deadline.
- [ ] **A2: Fix `discourseComposer.ts:834` UNKNOWN-hour sanitizer bug** (scope `"dữ kiện"` → `"vị trí sao"` replacement strictly away from `date_only` / unknown-hour prose) and tighten `buildDateOnlyHero` / `DateReadingV2` (`readingDocumentBuilder.ts:1596-1828`).
- [ ] **A3: Populate lean narrative fields in `readingDocumentBuilder.ts` & `discourseComposer.ts`** (`verdictHeadlineVi`, `quickFacts`, `themeTitleVi`, `storyLeadVi`, `followUpQuestionsVi`) cleanly across all 6 chapters and 3 silos. Keep strings compact for `<= 250,000` byte budget and preserve all existing test invariants (`headlineVi` has `menh.branchVi`, `wordCount` matches `computeChapterWordCount`, no `"nên làm"`/`"nên tránh"`).
- [ ] **A4: Upgrade `workers/vanmenh-ai/src/index.ts`** — extend `ALLOWED_FOCUS_TOPICS` (keep 5 legacy + add 6 `READING_CHAPTER_FOCUS_TOPICS`), bump synthesize cache to `v: 6`, upgrade `SYSTEM_PROMPT_THAY_SO`, `SYSTEM_PROMPT_CHAT_PLAIN`, `SYSTEM_PROMPT_CHAT_EXPERT` to `4eb190b1` conversational mastery (xưng `bạn`, vivid metaphors, balanced cát/hung, 5-layer awareness, zero hallucination/`/100`/medical/gambling/fatalism), bound `probeAiStreamForVisibleText` total budget `<= 18s`, and add `15s` post-probe chunk read deadline.
- [ ] **A5: Verify & Commit** — run `pnpm typecheck`, `pnpm run test:server`, `pnpm run test:diff`, `pnpm run test:guardrails` (all PASS), verify `bundle-payload-budget.test.ts` headroom, commit on worktree branch.

---

### Lane B — `copilot` (Worktree `reading-frontend-ux`)
**Files:**
- Modify: `apps/web/src/lib/aiChartEvidence.ts`
- Modify: `apps/web/src/components/expert/floatingChatBus.ts`
- Modify: `apps/web/src/components/expert/FloatingAiChatWidget.tsx`
- Modify: `apps/web/src/east/EastStudioWorkspace.tsx`
- Modify: `apps/web/src/components/plain-reading/PlainReadingView.tsx`
- Modify: `apps/web/src/components/plain-reading/ChapterAiEnhancementPanel.tsx`
- Modify: `apps/web/src/components/plain-reading/ReadingAudioPlayer.tsx`
- Modify: `apps/web/src/components/plain-reading/plainReading.css`
- Create: `apps/web/tests/plain-reading-focused-v3.test.tsx`
- Modify affected existing tests (`continuous-reading.test.tsx`, `continuous-six-chapters-wasm.test.tsx`, `plain-reading-deep-ui.test.tsx`, `chapter-ai-enhancement-panel.test.tsx`, etc.) and `apps/web/tests/e2e/mumu-adb-smoke.mjs`.

**Tasks:**
- [ ] **B1: Extend `aiChartEvidence.ts`** — split `getTurnstileToken` OUTSIDE the 22s fetch `AbortController`, return typed error states (`403`/`429`/`503`/`aborted`), and export `streamChapterDeepReading` calling `/ai/chat` (`stream: true`) with an in-memory Map cache keyed by `(chartHash, chapterId, readingMode)`.
- [ ] **B2: Contextual Chat Bus (`floatingChatBus.ts` + `FloatingAiChatWidget.tsx`)** — add optional `autoSend?: boolean` and `chapterTitleVi?: string` to `OpenFloatingAiChatDetail`; open drawer and auto-submit safely when triggered from chapter follow-up chips, honoring synced `readingMode`.
- [ ] **B3: Wire `EastStudioWorkspace.tsx`** — pass optional `report`, `readingMode={readingPrefs.mode}`, and `onReadingModeChange` into `PlainReadingView`.
- [ ] **B4: Redesign `PlainReadingView.tsx`, `ChapterAiEnhancementPanel.tsx`, `ReadingAudioPlayer.tsx`, `plainReading.css`**:
  - Compact 1-screen Hero (`verdictHeadlineVi ?? headlineVi`, 3–4 plain `quickFacts` chips, `Dễ hiểu | Chuyên sâu` toggle, Audio bar + `Từng chương | Cuộn liền mạch` toggle).
  - Focused Chapter Reader default: sticky 6-chapter tab rail (`Bản thân`, `Học & Nghề`, `Tiền & Nhà`, `Tình cảm`, `Dưỡng sinh`, `Vận năm`), 1 active chapter + `← Chương trước` / `Chương tiếp →`, plus `Cuộn liền mạch` full view preserving all `data-testid`s for full-scroll assertions.
  - Safe inline `**bold**` React renderer wrapped in `GlossaryText` (zero `dangerouslySetInnerHTML`, zero raw asterisks, zero emojis, zero `<Sparkles>`).
  - `Dễ hiểu` mode displays `storyLeadVi ?? leadParagraphVi` + `guidanceBulletsVi`, collapsing scholarly `sections`/`baziBlock` into `<details>` (`Xem lý giải chi tiết theo từng cung & Bát Tự`); `Chuyên sâu` mode expands them. Keep collapsed `Cơ sở & Nguồn`.
  - Upgrade single `ChapterAiEnhancementPanel.tsx` (`Phân tích sâu hơn bằng AI`) to stream via `streamChapterDeepReading` (keeping legacy props working when `report`/worker mode omitted in existing tests, or upgrading tests cleanly).
  - Render 2–3 `Câu hỏi gợi ý về chương này:` chips (`followUpQuestionsVi`) launching `openFloatingAiChat({ prefillQuestion, topicId: READING_CHAPTER_QA_TOPIC_IDS[chapter.id], chapterTitleVi, autoSend: true })`.
  - Refresh `DateReading` (clean 3-pillar cards + `Đối chiếu giờ sinh` CTA).
  - Update `computeReadingContentFingerprint` with new optional fields and `ReadingAudioPlayer.tsx` speech builders (`stripMarkdownForSpeech`).
  - Chrome 110 fallbacks before every `color-mix()`, `>= 44px` touch targets, `0` horizontal overflow down to `360px`, both `hoang-giay` and `son-mai` themes.
- [ ] **B5: Tests & MuMu Smoke Script** — add `plain-reading-focused-v3.test.tsx`, update affected reading tests, and update `apps/web/tests/e2e/mumu-adb-smoke.mjs` for Focused Chapter Reader.
- [ ] **B6: Verify & Commit** — run `pnpm typecheck`, `pnpm --filter @vanmenh/web test`, `pnpm build` (all PASS, initial chunk `<= 280 KB`), commit on worktree branch.

---

### Stage 3 — Merge & Cross-Agent Peer Review
- Merge Lane A and Lane B into `feat/reading-narrative-ux-v3`.
- Dispatch `copilot` to review Lane A's diff; dispatch `opencode` to review Lane B's diff. Fix all valid findings and commit.

### Stage 4 — Full Test Suite + MuMu Headless Android + PC Localhost Visual QA (Max 2 Loops)
- Run `pnpm typecheck`, `pnpm test`, `pnpm run test:guardrails`, `pnpm build`, `node ops/continuous-ux/audit-live.mjs --serve --json`.
- Boot MuMu headless via `MuMuManager.exe`, run `pnpm run test:e2e:mumu <serial>`.
- Capture Playwright screenshots + extracted Vietnamese text across Mobile (360/390px) and Desktop (1280×800), both themes, `Dễ hiểu`/`Chuyên sâu`, `Từng chương`/`Cuộn liền mạch`, AI streaming panel, chat widget, and `DateReading`.
- Delegate visual + prose inspection to read-only subagent (text-only report). Apply targeted fixes if needed and run Loop 2.

### Stage 5 — Live Deploy & Verification
- Deploy CF Worker `vanmenh-ai` (`npx wrangler deploy`) + smoke test live `/ai/synthesize` & `/ai/chat`.
- Push & merge PR into `main` on `sovana-lab/vanmenh`, deploy Vercel Production (`vercel --prod --meta githubOrg=sovana-lab`), run `node ops/continuous-ux/audit-live.mjs --url https://vanmenh-tuvi.vercel.app --json`.
- Update `D:\agentmemory\vault\pinned\vanmenh.md` and `memory_checkpoint`.
