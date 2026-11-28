# Vận Mệnh — Mobile-First Readability & Free Deterministic Expert Reading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Vận Mệnh's UI and synthesis pipeline to remove all 3D WebGL overhead, make mobile (`360px–430px`) reading effortless in a warm paper-first layout, and ship a 100% free, zero-hallucination deterministic Expert Reading suite (Tâm Điểm, Bắt Mạch 6 khía cạnh, 3-year past verification, 12-palace `/100` scores, 12-month wave with `Nên/Tránh`, 6-chapter 2-layer Handbook, and 7-topic + free-text Hỏi Chuyên Gia Q&A) with traceable classical citations.

**Architecture:**
- Backend (`api/_lib/expertTypes.ts`, `api/_lib/expertScoring.ts`, `api/_lib/expertSynthesis.ts`, `api/_lib/expertQa.ts`, `api/expert/ask.ts`) derives all scores, past-3-year transits, 12-month waves, 6-chapter 2-layer prose, and 12-year forward timing scans strictly from `ChartIR` / `castZiweiChart` + `kb/vanmenh_rules.json` + `dinhTapReport` + `structuredPatterns` + `bazi`, keeping `packages/kernel` frozen and `/api/chart/bundle` strictly additive.
- Frontend (`apps/web`) strips `three` / `@react-three/fiber` / `src/three/*` / `ThienThoiThresholdOverlay`, flips default theme to light warm parchment (`hoang-giay`), collapses the birth form into a 1-line sticky bar after submission, and organizes all features into 5 mobile-first tabs (`Bắt Mạch`, `Lá Số 12 Cung`, `Chuyên Gia (6 Chương)`, `Hỏi Chuyên Gia`, `Mở Rộng`).

**Tech Stack:** TypeScript 5.7, React 18, Vite 6, Vitest 2, Node 22 Vercel Functions, `@sovana/geo-time`, `@sovana/kernel`, `@sovana/solver`, `@vanmenh/kb`, Lucide React, Motion.

**Spec:** [2026-11-28-mobile-expert-reading-redesign-design.md](file:///e:/tuvi-master/vanmenh/docs/superpowers/specs/2026-11-28-mobile-expert-reading-redesign-design.md)

## Global Constraints

- 100% free, 0đ external LLM cost, stateless (no auth/DB), strict CSP (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`).
- Do NOT modify `packages/geo-time` or `packages/kernel` star placement formulas (0 TS↔Python `chartSha256` drift).
- Keep `/api/chart/bundle` strictly additive; `expertReport` delta `<= 60 KB` raw / `<= 14 KB` gzipped and `<= 40ms` warm compute overhead.
- Preserve zero-hour-leak invariant: when `rectStatus === 'INVARIANT_INTERSECTION'`, both `expertReport` (`mode: 'INVARIANT_ONLY'`) and `POST /api/expert/ask` MUST NOT emit any hour-dependent Ziwei palace, Địa Chi branch, or Đại Hạn age range.
- Zero hallucination: every star name, brightness, Tuần/Triệt flag, palace branch, and Đại Hạn age range in prose MUST exist in the computed `ChartIR` / `castZiweiChart`.
- Zero `three` / WebGL chunks in `apps/web/dist/assets/`.
- Mobile (`390×844`): default light warm parchment (`hoang-giay`), body prose `>= 16px`, zero horizontal overflow (`scrollWidth <= innerWidth`), tap targets `>= 44px × 44px`.

## Review Focus

1. **Birth year close to `targetYear` (infant/child chart, e.g. born 2025 viewing 2026):** `pastYears` skips years `< birthYear` without crashing or producing negative nominal ages.
2. **Vô Chính Diệu (empty major-star) palace in Mệnh, Quan Lộc, Tài Bạch, or Phu Thê:** scoring, 6-aspect Bắt Mạch, 6 chapters, and Q&A borrow stars cleanly from opposite palace and explicitly mention "Vô Chính Diệu · mượn sao đối cung".
3. **`rectStatus === 'INVARIANT_INTERSECTION'` (uncertain birth hour):** zero leak of hour-dependent palace names/branches/Đại Hạn in both `bundle.expertReport` and `POST /api/expert/ask`, returning Bát Tự invariant insights + CTA to `Khảo Giờ Sinh`.
4. **Free-text Vietnamese Q&A with explicit year or diacritic-free typing (e.g. `"nam 2029 co nen mua nha khong"` or `"năm bao nhiêu tuổi phù hợp nên duyên vợ chồng"`):** intent router extracts topic, sub-intent, and explicit year `YYYY` deterministically; rejects invalid/oversized input with 400.
5. **Legacy share URLs (`#?step=3&realm=tu-vi...`, `realm=khao-gio`, `realm=bat-tu`, `realm=gieo-que`):** `urlState` gracefully maps old `realm` parameters onto the new 5 tabs without breaking shared links.

---

### Task 1: Shared Expert Report Types & Quantitative Scoring Engine (`expertTypes.ts` + `expertScoring.ts`)

**Files:**
- Create: `api/_lib/expertTypes.ts`
- Create: `api/_lib/expertScoring.ts`
- Modify: `apps/web/src/types/viewModels.ts` (mirror `WebExpert*` view-model types)
- Test: `tests/server/expert-synthesis.test.ts`

**Interfaces:**
- Consumes: `ChartIR`, `ZiweiChartIR`, `ZiweiPalaceIR`, `ZiweiSilo`, `castZiweiChart`, `NormalizedBirthTemporal`, `ValidatedBirthInput`
- Produces:
  - `computeExpertPalaceScores(sheet: ZiweiChartIR): ExpertPalaceScore[]`
  - `detectTuHuyetAlert(sheet: ZiweiChartIR, scores: readonly ExpertPalaceScore[]): ExpertTuHuyetAlert`
  - `computePastThreeYears(temporal: NormalizedBirthTemporal, gender: 'male' | 'female', birthYear: number, targetYear: number, silo: ZiweiSilo): ExpertPastYearCheck[]`
  - `computeMonthlyFortuneWave(sheet: ZiweiChartIR, scores: readonly ExpertPalaceScore[], targetYear: number): ExpertMonthlyWaveEntry[]`

- [ ] **Step 1:** Write failing unit tests in `tests/server/expert-synthesis.test.ts` covering:
  - 12 palace scores strictly within `[25, 98]` with deterministic tier labels & external Tam Hợp / Xung Chiếu breakdown
  - Vô Chính Diệu palace borrowing opposite major stars
  - `computePastThreeYears` returning 3 past years for adults and skipping years `< birthYear` for a 2025 baby viewing 2026
  - `computeMonthlyFortuneWave` returning all 12 months with >= 1 `Đỉnh Lộc`, >= 1 `Đáy Hạn`, and 2 concrete `nenLamVi` + 2 `canTranhVi` per month
- [ ] **Step 2:** Run `pnpm --filter @sovana/kernel build && npx vitest run --config vitest.server.config.ts tests/server/expert-synthesis.test.ts` → verify FAIL.
- [ ] **Step 3:** Implement `api/_lib/expertTypes.ts` and `api/_lib/expertScoring.ts` + add matching types to `apps/web/src/types/viewModels.ts`.
- [ ] **Step 4:** Re-run server test → verify PASS.

---

### Task 2: Deterministic Narrative Synthesizer (`expertSynthesis.ts`) & `/api/chart/bundle` Integration

**Files:**
- Create: `api/_lib/expertSynthesis.ts`
- Modify: `api/_lib/bundle.ts` (attach `expertReport` to bundle response; enforce `INVARIANT_ONLY` mode when `isInvariantIntersection`)
- Test: `tests/server/expert-synthesis.test.ts` + `tests/server/api-handlers.test.ts`

**Interfaces:**
- Consumes: `expertTypes.ts`, `expertScoring.ts`, `ChartIR`, `WebZiweiSheetViewModel`, `WebBaziViewModel`, `SolverReport`, `Map<string, VanmenhRuleIR>`
- Produces:
  - `buildExpertReport(params: BuildExpertReportParams): ExpertReportViewModel`
  - `buildInvariantExpertReport(params: BuildInvariantExpertReportParams): ExpertReportViewModel`
  - `STAR_PLAIN_PROFILE`, `PALACE_DOMAIN_META`, `collectClassicalCitations(...)` (reused by `expertQa.ts`)

- [ ] **Step 1:** Add failing tests to `tests/server/expert-synthesis.test.ts` asserting:
  - `expertReport.mode === 'FULL'` contains `headline`, `sixAspects` (length 6), `pastYears`, `palaceScores` (length 12), `monthlyWave` (length 12), `chapters` (length 6, each with non-empty `layer1Practical` + `layer2Evidence.classicalCitations.length >= 1`), `daiHanRoadmap` (8+ decades with real calendar years and active current decade), and `qaPresets` (7 topics + personalized age/star suggested questions)
  - Zero-hallucination check across 10 diverse charts (including 2006-08-31 01:45 Thái Bình, Vô Chính Diệu, female/male, ages 20–55): every star/palace cited in `layer2Evidence` exists in `activeSheet`
  - `rectStatus === 'INVARIANT_INTERSECTION'` returns `expertReport.mode === 'INVARIANT_ONLY'` with zero leaked Ziwei palace/Địa Chi/Đại Hạn tokens
  - `expertReport` serialized JSON delta `<= 60 KB` raw / `<= 14 KB` gzipped
- [ ] **Step 2:** Run test → verify FAIL.
- [ ] **Step 3:** Implement `api/_lib/expertSynthesis.ts` (rich natural Vietnamese prose lexicon for all 14 Chính Tinh + key Phụ/Sát/Tuần/Triệt/Tứ Hóa, 6 aspects, 6 two-layer chapters, 8 Đại Hạn roadmap, and 7-topic Q&A presets) and wire into `api/_lib/bundle.ts`.
- [ ] **Step 4:** Run `npx vitest run --config vitest.server.config.ts` → verify all server tests PASS (including existing `api-handlers.test.ts`, `bundle-security.test.ts`, `chart-corpus.test.ts`).

---

### Task 3: Deterministic "Hỏi Chuyên Gia" Engine (`expertQa.ts` + `POST /api/expert/ask`)

**Files:**
- Create: `api/_lib/expertQa.ts`
- Create: `api/expert/ask.ts`
- Modify: `api/_lib/validation.ts` (add `validateExpertAskBody`)
- Modify: `apps/web/scripts/serve-e2e.mjs` (register `/api/expert/ask`)
- Modify: `apps/web/src/lib/apiClient.ts` (add `askExpertQuestion`)
- Test: `tests/server/expert-qa.test.ts`

**Interfaces:**
- Consumes: `expertTypes.ts`, `expertScoring.ts`, `expertSynthesis.ts`, `castZiweiChart`, `computeServerChartBundle` helpers
- Produces:
  - `classifyQuestionIntent(questionText: string, explicitTopic?: ExpertQaTopicId, defaultYear?: number): ExpertQaIntent`
  - `answerExpertQuestion(params: AnswerExpertQuestionParams): ExpertQaAnswer`
  - HTTP `POST /api/expert/ask` returning `{ ok: true, answer: ExpertQaAnswer }` (rate-limited, 400 on invalid input, 405 on non-POST)

- [ ] **Step 1:** Write failing tests in `tests/server/expert-qa.test.ts` testing:
  - All 7 topics (`cong-danh`, `tien-bac`, `tinh-duyen`, `nha-dat`, `suc-khoe`, `con-cai`, `nam-hien-tai`) produce 4 structured paragraphs (`verdictVi`, `starAnalysisVi`, `timingAnalysisVi`, `cautionAndAdviceVi`), `stepsTraceVi`, `evidence`, `disclaimerVi`, and deterministic `code`
  - Vietnamese free-text intent routing (with and without diacritics): `"năm bao nhiêu tuổi phù hợp nên duyên vợ chồng"` → `tinh-duyen` (`TIMING_MARRIAGE`) scanning 12 years strictly via `castZiweiChart`; `"nam 2029 co nen mua nha khong"` → `nha-dat` + `focusYear = 2029`
  - `rectStatus === 'INVARIANT_INTERSECTION'` returns invariant Bát Tự guidance with zero leaked Ziwei palace/hour info
  - Validation rejects empty/too-long (`> 600` chars) questions with HTTP 400 and non-POST with HTTP 405
- [ ] **Step 2:** Run `npx vitest run --config vitest.server.config.ts tests/server/expert-qa.test.ts` → verify FAIL.
- [ ] **Step 3:** Implement `validateExpertAskBody`, `api/_lib/expertQa.ts`, `api/expert/ask.ts`, register in `serve-e2e.mjs`, and expose `askExpertQuestion` in `apps/web/src/lib/apiClient.ts`.
- [ ] **Step 4:** Run `npx vitest run --config vitest.server.config.ts` → verify PASS.

---

### Task 4: Remove 3D Sanctuary & Rebuild Mobile-First Warm Paper Design System

**Files:**
- Delete: `apps/web/src/three/*`, `apps/web/src/components/ThienThoiThresholdOverlay.tsx`
- Modify: `apps/web/package.json` (remove `three`, `@react-three/fiber`, `@types/three`)
- Modify: `apps/web/vite.config.ts` (remove `three-sanctuary-vendor` chunk)
- Modify: `apps/web/src/lib/theme.ts` (default `'hoang-giay'`, storage key `'vanmenh.theme.v2'`)
- Modify: `apps/web/src/lib/urlState.ts` (map legacy `realm` params seamlessly onto new 5 tabs `ExpertTabId`)
- Modify: `apps/web/src/styles/theme.css` (warm parchment paper default tokens `#FAF6EE`/`#FFFDF9`/`#1C1917`/`#991B1B`/`#9A6F22`, readable `16–17px` mobile body prose, clean 5-tab bar, 2-layer chapter cards, Q&A parchment frame, progress ring, SVG wave styles, `@media print` clean print rules; delete unused 3D spatial-split CSS)

**Interfaces:**
- Produces: `ExpertTabId = 'bat-mach' | 'la-so' | 'chuyen-gia' | 'hoi-chuyen-gia' | 'mo-rong'`, `THEME_STORAGE_KEY = 'vanmenh.theme.v2'`, default `'hoang-giay'`.

- [ ] **Step 1:** Remove 3D files and dependencies, update `vite.config.ts`, `theme.ts`, `urlState.ts`, and `theme.css`.
- [ ] **Step 2:** Verify `pnpm --filter @vanmenh/web typecheck` flags only the `App.tsx` / legacy test imports we are replacing in Tasks 5–6.

---

### Task 5: Build the 5-Tab Mobile-First UI & Expert Reading Components

**Files:**
- Create: `apps/web/src/components/expert/ExpertOverviewTab.tsx` (Tab 1: Tâm Điểm + Tử Huyệt + 6 khía cạnh Bắt Mạch + Kiểm chứng 3 năm quá khứ + Điểm 12 cung `/100` + Sóng vận hạn 12 tháng SVG + full 12-month `Nên/Tránh` cards)
- Create: `apps/web/src/components/expert/ExpertHandbookTab.tsx` (Tab 3: 6-Chapter 2-Layer Handbook + global source toggle + 8 Đại Vận timeline + Print & Copy)
- Create: `apps/web/src/components/expert/ExpertQaTab.tsx` (Tab 4: Parchment Q&A with 7 Han-seal topic chips + dynamic chart-aware hint + personalized question chips + free-text input + 500ms step progress ring + 4-paragraph structured answer + citations + disclaimer + print + session Q&A history)
- Create: `apps/web/src/components/expert/ExtendedToolsTab.tsx` (Tab 5: Bát Tự & Lục Hào + Hợp Bàn + Khảo Giờ Sinh + Hồ sơ/Xuất ảnh/Donate)
- Create: `apps/web/src/components/expert/CitationAccordion.tsx` (Reusable Tầng 2 source & star evidence disclosure block)
- Modify: `apps/web/src/components/MobilePalaceDeck.tsx` (upgrade to `thienbantuvi`-style full-width readable 4-core-first + "Xem thêm 8 cung còn lại" stacked cards with 2-column Cát/Hung split & tap-to-inspect)
- Modify: `apps/web/src/components/PalaceEditorialSheet.tsx` (mobile default card view + toggle to classic 4×4 table; keep desktop 4×4 Tam Hợp/Xung Chiếu + 4-column Palace Inspector)
- Modify: `apps/web/src/components/Step1Calibration.tsx` (add 5 quick-pick Vietnam city pills `Hà Nội`, `TP.HCM`, `Đà Nẵng`, `Hải Phòng`, `Cần Thơ` + streamline mobile spacing and CTA copy `"Lập Lá Số & Xem Luận Giải"`)
- Modify: `apps/web/src/App.tsx` (replace 3D Sanctuary + 5 cõi with clean header, single-task Hero/Input card → collapsed 1-line sticky profile bar + sticky 5-tab bar + floating scroll-to-top button + clean routing for uncertain hours to `Khảo Giờ Sinh`)
- Modify: `apps/web/src/lib/textDossier.ts` (include Expert Summary & 6 Chapters in exported plain-text dossier)

- [ ] **Step 1:** Implement `CitationAccordion.tsx`, `ExpertOverviewTab.tsx`, `ExpertHandbookTab.tsx`, `ExpertQaTab.tsx`, `ExtendedToolsTab.tsx`.
- [ ] **Step 2:** Upgrade `MobilePalaceDeck.tsx`, `PalaceEditorialSheet.tsx`, `Step1Calibration.tsx`, `textDossier.ts`, and rewrite `App.tsx` around the clean 5-tab mobile-first layout (zero 3D).
- [ ] **Step 3:** Run `pnpm run typecheck` and `pnpm run build`, verify 0 errors and 0 Three.js chunks in `apps/web/dist/assets/`.

---

### Task 6: Update Test Suite, Add New Unit/Component Tests & Full Verification Gate

**Files:**
- Modify: `apps/web/tests/fixtures/mockBundle.ts` (add realistic `expertReport` fixture)
- Modify: `apps/web/tests/web.smoke.test.tsx`, `apps/web/tests/m2-regression.test.tsx`, `apps/web/tests/ui-and-poster.test.tsx`, `apps/web/tests/spatial-overhaul.test.tsx` (align assertions to 3D-free light paper default & 5-tab UI)
- Create: `apps/web/tests/expert-ui.test.tsx` (component tests for `ExpertOverviewTab`, `ExpertHandbookTab` 2-layer citation toggle, `ExpertQaTab` topic chips + ask flow, `MobilePalaceDeck` 4+8 disclosure, and `INVARIANT_ONLY` CTA)

- [ ] **Step 1:** Update fixture & legacy UI tests and add `apps/web/tests/expert-ui.test.tsx`.
- [ ] **Step 2:** Run full verification suite: `pnpm run typecheck && pnpm run test && pnpm run build`.
- [ ] **Step 3:** Start local production server (`node apps/web/scripts/serve-e2e.mjs --port 4175`) and inspect live in a real browser at both **`390×844` (mobile)** and **`1280×800` (desktop)** (testing a real birth profile including `31/08/2006 01:45 Thái Bình` across all 5 tabs, 12-month wave, 6-chapter handbook, Hỏi Chuyên Gia free-text question, zero horizontal overflow, dark/light toggle, and 0 console errors).
