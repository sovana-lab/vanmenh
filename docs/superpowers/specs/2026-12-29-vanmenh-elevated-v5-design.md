# Vận Mệnh Elevated v5 — Design & Architecture Spec

- **Date:** 2026-12-29
- **Branch:** `feat/vanmenh-elevated-v5`
- **Google Stitch Project:** `projects/4556902085932075976` (*Vận Mệnh v5 — Tĩnh Thất Huyền Học Điện Ảnh*)
  - Desktop Landing (`1440px`): `projects/4556902085932075976/screens/ebaa6eac9a7743f9b6fd0cc7a259fd35`
  - Mobile Landing (`390px`, Hoàng Giấy): `projects/4556902085932075976/screens/d67cdcd1b6c845e5a4df202b087ce712`
  - Chart Image Scanner Modal: `projects/4556902085932075976/screens/9bd88874b4c04037a414b77d0ef883ec`
  - Studio Plain Reading + Tiên Sinh Companion Dock: `projects/4556902085932075976/screens/30e873e648104d7db97ba7d39cc3b504`

## 1. Intent & Agreed Requirements
1. **Aesthetic Direction:** Elevate *Tĩnh Thất Huyền Học Điện Ảnh* — preserve `Sơn Mài Đêm` (`#120E0B`/`#1A1410`/`#F2E8D5`/`#D8B365`/`#C83219`) and `Hoàng Giấy` (`#EFE4CE`/`#18130F`/`#3E3328`) DNA while enriching depth, bespoke classical artwork (`hero-sanctuary-v5.webp`), smooth `motion` choreography, and subtle procedural Web Audio SFX.
2. **Chart Image Scanner (Hybrid 2-Tier, Zero-PII):**
   - Client compresses image (`<= 1280px`, JPEG `0.82`, `< 650 KB`) and posts to Cloudflare Worker `POST /ai/scan-chart` (RAM-only, zero image logging/storage, `SYNTH_RATE_LIMITER`, optional Turnstile).
   - **Tier 1:** Extracts Birth Date/Time (Solar or Lunar), Shichen, Gender, optional Name → 1-tap Verification Card → auto-converts Lunar→Solar via `/api/calendar/convert` → recasts 100% deterministically via Rust `sovana` engine.
   - **Tier 2:** If birth date is masked/obscured, extracts preliminary `menhBranch`, `menhStars`, `thanBranch`, `cucName`, `banMenh` and guides user to enter birth date or run hour rectification.
3. **Mini-Character *Tiên Sinh Khâm Thiên Giám*:**
   - Bespoke classical ink-wash + gold-leaf medallion series (`tien-sinh-greeting.webp`, `tien-sinh-thinking.webp`, `tien-sinh-explaining.webp`, `tien-sinh-auspicious.webp`).
   - Inline in Landing Hero & Chart Scanner; docked in Studio as the **single unified floating companion + 1-tap AI Chat trigger** (integrated into `FloatingAiChatWidget`, ZERO duplicate FABs, minimizable to a compact `命` seal, dismissible/restorable in `localStorage`, clears mobile bottom nav bar & safe area).
4. **Ceremonial Intro (~1.8s):**
   - First-visit non-blocking ritual veil (rotating Khâm Thiên Giám seal + 12-branch ring + ink-mist parting + Tiên Sinh welcome + 1-tap sound toggle).
   - Immediately skippable (`Click`/`Esc`/Skip button), auto-skipped on `prefers-reduced-motion` and subsequent visits in the same session (`sessionStorage`), replayable via subtle trigger.
5. **Eliminate Duplicate "Lập lá số":**
   - Single **Unified Entry Portal** above-the-fold in Hero with 2 parallel modes (**Nhập ngày giờ sinh** | **Quét ảnh lá số**) + quiet link *"Xem thử lá số mẫu"* + 1 concise trust strip.
   - Removed duplicate red CTA (`landing-story-start-btn`) & duplicate trust strip below Bước 3.
   - Removed duplicate chart-casting card (`landing-tool-chart`) from the bottom Tools Grid.
   - When `hasCast === true`, Landing shows a clean "Lá số đang mở" resume bar + modal trigger (no duplicate inline form).
6. **Interactive 12-Palace Preview & Tactile Audio:**
   - `InteractiveAstrolabePreview` on Landing lets visitors tap/hover any of the 12 branches to highlight Tam Phương Tứ Chính with Ngũ Cung chime and plain-Vietnamese snippet.
   - New procedural Web Audio SFX in `sacredAudio.ts`: `playPaperTurn`, `playSealStamp`, `playScanPulse`, `playPalaceChime(branchIndex)`, `playCompanionWhisper` (gated by `sfxEnabled`/`sfxVolume`, zero autoplay before gesture).

## 2. Constraints & Release Target
- Branch `feat/vanmenh-elevated-v5` (never push to `main`).
- Vercel Hobby cap: non-`_lib` `.ts` routes under `api/` strictly `<= 12` (12/12).
- `WASM_COUNT=1`, keep `vendor/sovana-*-0.7.0.tgz` untouched.
- Main JS entry chunk strictly `< 280 KB` (lazy-load `CeremonialIntro`, `ChartScanModal`, `TienSinhCompanion`).
- Zero-PII: never touch `e:\tuvi-master\profiles/` in tests or live smoke calls.
- Release: deploy Cloudflare Worker `vanmenh-ai` + **Vercel Preview URL** (NO `--prod` yet).

## 3. Swarm File Ownership (Disjoint)
- `worker-vision-backend`: `workers/vanmenh-ai/src/chartScanner.ts`, `workers/vanmenh-ai/src/index.ts`, `tests/worker-scan-chart.test.ts`, `apps/web/src/lib/chartScannerClient.ts`, `apps/web/src/__tests__/chartScannerClient.test.ts`.
- `worker-companion-audio`: `apps/web/src/components/companion/*`, `apps/web/src/lib/sacredAudio.ts`, `apps/web/src/components/studio/ImperialAtmosphere.tsx`, `apps/web/src/components/expert/FloatingAiChatWidget.tsx`.
- `worker-landing-intro`: `apps/web/src/components/studio/CeremonialIntro.tsx`, `apps/web/src/components/studio/ChartScanModal.tsx`, `apps/web/src/components/studio/InteractiveAstrolabePreview.tsx`, `apps/web/src/components/studio/LandingPage.tsx`, `apps/web/src/styles/landing-sanctuary.css`.
- `worker-integration-micro`: `apps/web/src/east/EastApp.tsx`, `apps/web/src/east/EastLandingShell.tsx`, `apps/web/src/east/EastModalsLayer.tsx`, `apps/web/src/components/studio/StudioShell.tsx`, `apps/web/src/components/palace-editorial/PalaceCell.tsx`, `apps/web/src/components/palace-editorial/PalaceEditorialSheet.tsx`, `apps/web/src/components/plain-reading/PlainReadingView.tsx`, `apps/web/src/styles/index.css`, `DESIGN.md`, and affected existing unit/E2E tests.
- `verifier`: independent test/build/Worker deploy/Playwright + Axe + ADB check + Vercel Preview URL deploy.
