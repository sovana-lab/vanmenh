# Vận Mệnh — Continuous UX Improvement Cycle Log

Tracks baseline and recurring 15-minute autonomous UX improvement cycles against `RUBRIC.md` (`>= 21.0 / 25` target + 8 Hard Gates) and `BACKLOG.md`.

---

## Cycle 0 — Pre-M1 Baseline Audit
- **Timestamp:** `2026-11-25T05:00:00Z`
- **Target:** Pre-M1 `https://vanmenh-tuvi.vercel.app` (Baseline Discovery Survey)
- **Status:** `BASELINE (PRE-M1)`
- **Rubric Score:** **9.5 / 25 (Mobile)** · **12.0 / 25 (Desktop)**
  - Axis 1 (First-Screen Clarity & Value Prop): `1.5` (M) / `2.5` (D)
  - Axis 2 (Visual Hierarchy & Progressive Disclosure): `2.0` (M) / `2.5` (D)
  - Axis 3 (Cognitive Load & Calmness): `1.5` (M) / `2.0` (D)
  - Axis 4 (Plain-Language Vietnamese Copy): `2.0` (M) / `2.0` (D)
  - Axis 5 (Mobile Ergonomics, Task Flow & VietQR): `2.5` (M) / `3.0` (D)
- **Observed Issues:**
  1. Tall masthead + full-width sample showcase pushed the birth input form below the `375×812` mobile fold (`y >= 812`).
  2. Full 12-ring topographic chart, advanced options, and 30+ controls competed on Step 1 before the user entered their birth date.
  3. Engineering jargon (`"Xuất Ảnh Retina"`, `"Retina 2x"`, `"DE440s"`, `"WGS-84 Vincenty"`, `"Định Bàn Mù"`, `"QĐ 121-CP"`, `"#hash"`) leaked into default user views.
  4. No MB Bank VietQR donation integration was present.

---

## Cycle 1 — Post-M1 Live Production Verification & Loop Activation
- **Timestamp:** `2026-11-25T06:30:02.195Z` *(verified across 3 consecutive passing runs: `06:29:35.841Z`, `06:29:49.168Z`, `06:30:02.195Z`)*
- **Target:** `https://vanmenh-tuvi.vercel.app` (Deployment `dpl_7YWgijiigJskBxvkg2SHdmbgexad`)
- **Command:** `pnpm run audit:live -- --json` (3 consecutive runs)
- **Status:** `PASS` (All 8 Hard Gates green; `passed: true`, `failures: []` on 3/3 consecutive runs)
- **Verified Live Measurements:**
  - **HTTP & Assets:** `GET /` `HTTP 200`; `GET /donate/mb-vietqr.jpg` `HTTP 200` (`image/jpeg`); `0` console errors, `0` page errors, `0` failed requests, `0` origin `HTTP >= 400`, `0` external Google Font requests; local `@fontsource` loaded (`Be Vietnam Pro`, `JetBrains Mono`, `Newsreader`).
  - **Mobile (`375×812`):**
    - `header.vm-header`: `115px` (`<= 140px` target)
    - `#step1-form-heading` Y: `145.6px` (`< 812px` above fold)
    - Step 1 `EXACT_TIME` primary CTA (`Xem lá số & luận giải ngay`): visible, bottom `1091.7px`
    - Footer `[data-testid="donate-trigger"]`: visible, `202×44px` (`>= 44×44px`)
    - Horizontal overflow: `0px` (Step 1), `0px` (Step 3)
    - Undersized controls (`< 43.5px`): `0` (Step 1), `0` (Step 3)
    - Step 3 `svg[viewBox="0 0 640 640"] [role="button"]`: `12` wedges, `0` undersized, wedge click responded cleanly (`true`)
    - Footer Donate Modal & Step 3 Inline `section.vm-donate-card`: `img[src*="vietqr"]` `complete: true`, `473×1024px`, `MB Bank`, `NGUYEN THANH THE`, `0834310806`, `Sao chép số tài khoản` `193.8×44px`
    - Default-view forbidden jargon/enums/emojis/paywalls: `0` (Step 1), `0` (Step 3)
    - `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) critical/serious: `0` (Step 1), `0` (Donate Modal), `0` (Step 3)
  - **Desktop (`1440×900`):**
    - `header.vm-header`: `72.6px`
    - `#step1-form-heading` Y: `107.2px` (`< 812px` above fold)
    - Step 1 `EXACT_TIME` primary CTA (`Xem lá số & luận giải ngay`): visible, bottom `871.2px` (`< 900px` above fold)
    - Footer `[data-testid="donate-trigger"]`: visible, `202×44px`
    - Horizontal overflow: `0px` (Step 1), `0px` (Step 3)
    - Undersized controls (`< 43.5px`): `0` (Step 1), `0` (Step 3)
    - Step 3 `svg[viewBox="0 0 640 640"] [role="button"]`: `12` wedges, `0` undersized, wedge click responded cleanly (`true`)
    - Footer Donate Modal & Step 3 Inline `section.vm-donate-card`: `img[src*="vietqr"]` `complete: true`, `473×1024px`, `MB Bank`, `NGUYEN THANH THE`, `0834310806`, `Sao chép số tài khoản` `193.8×44px`
    - Default-view forbidden jargon/enums/emojis/paywalls: `0` (Step 1), `0` (Step 3)
    - `@axe-core/playwright` critical/serious: `0` (Step 1), `0` (Donate Modal), `0` (Step 3)
- **Rubric Score:** **23.0 / 25 (Mobile)** · **23.5 / 25 (Desktop)** *(Target `>= 21.0 / 25`; `+13.5` Mobile, `+11.5` Desktop vs Cycle 0)*
  - Axis 1 (First-Screen Clarity & Value Prop): `4.5` (M) / `5.0` (D)
  - Axis 2 (Visual Hierarchy & Progressive Disclosure): `4.5` (M) / `4.5` (D)
  - Axis 3 (Cognitive Load & Calmness): `5.0` (M) / `5.0` (D)
  - Axis 4 (Plain-Language Vietnamese Copy): `4.5` (M) / `4.5` (D) *(remaining `.TXT` `rectification.status` enum in `B-03`)*
  - Axis 5 (Mobile Zalo/Messenger Ergonomics, Task Flow & VietQR): `4.5` (M) / `4.5` (D) *(remaining `B-01`, `B-02`, `B-04` polish items)*
- **Next Queued Item (`BACKLOG.md`):** **`B-01`** (`TopographicTimeRing.tsx:436-456` corner legend `pointerEvents="none"`), followed by **`B-02`**, **`B-03`**, **`B-04`**.
