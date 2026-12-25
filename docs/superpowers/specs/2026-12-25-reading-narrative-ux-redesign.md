# Reading Narrative & Focused Chapter Reader Redesign (v3)

**Date:** 2026-12-25
**Branch:** `feat/reading-narrative-ux-v3`
**Status:** Approved for implementation (with Stage 0 Deep Research & EGM resolutions)

## Intent & Problem Statement
On `vanmenh-tuvi.vercel.app`, the primary Reading tab (`PlainReadingView.tsx`) renders the Hero coordinate dump, 7-item dot-separated subtitle, 3 dense executive takeaways, and all 6 long chapters (~15 minutes) sequentially as one vertical wall of text. The deterministic prose (`readingDocumentBuilder.ts`, `discourseComposer.ts`) reads dry and administrative, with 65–85 word Vô Chính Diệu opening sentences, separated jargon-heavy Bát Tự blocks, and fixed generic chapter titles.

By contrast, reference consultation `4eb190b1-feac-413b-ae23-e2c8780136be` succeeds because it opens with one human verdict, uses vivid chart-grounded thematic headings, explains stars through lived behavior and selective bold anchors, weaves Bát Tự naturally, balances strengths with friction honestly, applies 5-layer Tam Phương Tứ Chính awareness, and ends with sharp follow-up questions.

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  1. Compact 1-screen Executive Snapshot Hero (`verdictHeadlineVi` + 3–4 plain `quickFacts` chips + `Dễ hiểu | Chuyên sâu` toggle + Audio bar + `Từng chương | Cuộn liền mạch` toggle).
  2. Focused Chapter Reader default showing 1 active chapter at a time with sticky 6-chapter tab rail, `← Chương trước` / `Chương tiếp →` controls, and optional `Cuộn liền mạch` full scroll mode.
  3. Warmer, vivid, anti-Barnum deterministic narrative across all 6 chapters and 3 isolated silos (`nam-phai`, `toan-thu`, `bac-phai-phi-tinh`).
  4. Fix the confirmed `UNKNOWN`-hour sanitizer bug (`discourseComposer.ts:834` globally rewriting `"dữ kiện"` → `"vị trí sao"`).
  5. Single unified per-chapter AI slot (`ChapterAiEnhancementPanel.tsx`) streaming on-demand via existing CF Worker `/ai/chat` (`stream: true`) with client-side cache, split Turnstile timeout, and bounded SSE probe/chunk deadlines.
  6. Refresh `DateReading` (3-pillar unknown-hour view) and `ReadingAudioPlayer` speech synthesis text.
  7. Contextual follow-up question chips opening `FloatingAiChatWidget` with `autoSend: true`.
- **Non-Goals:** Redesigning `12 Cung`, `Công cụ`, `PrintFullDossier`, or `PalaceEditorialSheet`; touching `sovana` or `vendor/sovana-*-0.7.0.tgz`; adding new Vercel API routes (already at `12/12` Hobby cap).
- **Anti-Goals:** Zero hallucinations, zero `/100` Zi Wei scores, zero emojis or `<Sparkles>` icons, zero medical/gambling/fatalism claims, zero PII in code/tests/fixtures, zero cross-school rule leakage, zero `"nên làm"`/`"nên tránh"` filler phrases.

## Approaches Considered & Decision
1. **Deterministic-only rewrite** — Safe and zero-latency, but misses interactive conversational depth.
2. **AI-first streaming main page** — Warm prose, but slow, quota-sensitive, and loses deterministic zero-hallucination guarantees on initial paint.
3. **Hybrid 2-tier + Focused Chapter Reader (Selected)** — Lean additive deterministic fields render in 0ms; one unified on-demand AI slot streams deeper reading via existing `/ai/chat` SSE endpoint; client-side Map cache compensates for `caches.default` being bypassed on `*.workers.dev`.

## Stage 0 Deep Research & EGM Critic Resolutions
- **Deep Research (7 synthetic charts):** Confirmed coordinate-ledger Hero (`readingDocumentBuilder.ts:5826-5907`), overpacked takeaways (`:5510-5820`), 65–85 word VCD openings (`discourseComposer.ts:3646-3690, 4150-4165`), fixed chapter titles (`readingDocumentBuilder.ts:6862-6950`), jargon-heavy Bát Tự blocks (`discourseComposer.ts:3326-3561`), multi-layer annual dumps, and critical sanitizer rewrite bug (`discourseComposer.ts:834` turning `"dữ kiện"` → `"vị trí sao"` on `UNKNOWN`-hour `DateReading`).
- **`egm-zoom-out`:** Dropped redundant `openingLeadVi` & `keyPointsVi` (reuse `guidanceBulletsVi`). Kept **one** AI panel (`ChapterAiEnhancementPanel.tsx`) and reused existing `/ai/chat` SSE instead of duplicating SSE inside `/ai/synthesize`.
- **`egm-design`:** `bundle-payload-budget.test.ts` caps raw UTF-8 at `250,000` bytes (current heaviest chart: `201,858` bytes). Keep new fields tight (~3–5 KB delta). `caches.default` is disabled on `*.workers.dev`, so client Map cache is required. Split `getTurnstileToken` outside the 22s fetch `AbortController`. Bound `probeAiStreamForVisibleText` total budget `<= 18s` and add `15s` post-probe chunk read deadline. Hash new optional fields in `computeReadingContentFingerprint`.
- **`egm-comprehension`:** Use plain Vietnamese labels: `Dễ hiểu | Chuyên sâu`, `Từng chương | Cuộn liền mạch`, rail labels `Bản thân`, `Học & Nghề`, `Tiền & Nhà`, `Tình cảm`, `Dưỡng sinh`, `Vận năm`, Hero chips capped at 3–4 plain items, `Xem lý giải chi tiết theo từng cung & Bát Tự`, `Cơ sở & Nguồn`, `Phân tích sâu hơn bằng AI`, `Câu hỏi gợi ý về chương này:`, and `Đối chiếu giờ sinh` for unknown hour.
- **`egm-implementation-readiness`:** Locked `READING_CHAPTER_FOCUS_TOPICS` and `READING_CHAPTER_QA_TOPIC_IDS` in `shared/contracts/readingDocument.ts` before branching worktrees.

## Hard Constraints
- `bundle-payload-budget.test.ts`: `<= 250,000` raw UTF-8 bytes across all 10 benchmark charts; `<= 12` Vercel API routes.
- `ops/continuous-ux/audit-live.mjs`: initial `assets/index-*.js` `<= 280,000` bytes, zero `.map`, zero forbidden emojis/jargon, touch targets `>= 43.5px`, `0` horizontal overflow (360/390/1280px), `0` critical/serious Axe WCAG 2.1 AA violations.
- Chrome 110 CSS fallback before every `color-mix()` (`gen18-chrome110-css-fallback.test.ts`).
- Safe inline `**bold**` React rendering wrapped in `GlossaryText` (zero `dangerouslySetInnerHTML`, zero raw asterisks).
- Review Gate (CodeRabbit trial expired 2026-12-25): Cross-Agent Peer Review (`opencode` ↔ `copilot`) + full tests + MuMu headless Android & PC localhost Visual QA.

## Locked Additive Shared Contract (`shared/contracts/readingDocument.ts`)
- `QuickFactChipV2`: `{ labelVi: string; valueVi: string }`
- `HeroSummaryV2` additions (optional): `verdictHeadlineVi?`, `quickFacts?`
- `ChapterDocumentV2` additions (optional): `themeTitleVi?`, `storyLeadVi?`, `followUpQuestionsVi?`
- Shared constants: `READING_CHAPTER_FOCUS_TOPICS`, `READING_CHAPTER_QA_TOPIC_IDS`
- All existing fields (`headlineVi`, `subtitleVi`, `keyTakeawaysVi`, `leadParagraphVi`, `sections`, `practicalImplicationVi`, `guidanceBulletsVi`, `baziBlock`, `provenance`, `wordCount`) remain fully populated and backward-compatible.
