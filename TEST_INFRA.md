# TEST_INFRA.md — SOVANA × VẬN MỆNH Opaque-Box & 4-Tier Verification Specification

> **Status:** Authoritative Test Infrastructure Blueprint (Post-`b190441` Paper Sanctuary UI + V2 Cloud Loop Readiness)  
> **Scope:** `/home/antigravity/sovana-lab/vanmenh` + companion engine lockstep in `/home/antigravity/sovana-lab/sovana`  
> **Primary Specs Mapped:** `.agents/teamwork/ORIGINAL_REQUEST.md`, `PRODUCT.md` (workspace product constitution), `DESIGN.md`, `ROADMAP_V2_CLOUD_LOOP.md` (`V2-M1`..`V2-M6` & `V2-M7+`), `ops/continuous-ux/RUBRIC.md`

---

## 1. Architectural Shift & Core Philosophy

Following commit `b190441` (`feat(web,api): mobile-first paper UI, 6-chapter expert reading, Q&A API & remove 3D WebGL`), `vanmenh` retired Three.js / WebGL (`sacred-sanctuary-webgl`, `ThienThoiThresholdOverlay`, `nav.vm-stepper`, `TopographicTimeRing`, `SacPhongScrollReader`) in favor of a **light-first (`hoang-giay` default, `vanmenh.theme.v2`) Mobile-First Paper Sanctuary**:

- Sticky minimalist header (`header.vm-clean-header`) with audio, theme, saved profiles, desktop Hợp Bàn, `/agents`, and GitHub links (Pure MIT — zero donation/paywall prompts).
- Direct above-the-fold Landing Hero (`section.vm-hero-banner`) + quick instant divination CTA (`Gieo Quẻ Hỏi Việc Ngay`) + `Step1Calibration` birth entry tray (`#step1-form-heading`).
- Post-cast 1-line `.vm-profile-bar` (`Sửa`, `Mới`) + Sticky 6-Tab Workspace (`nav.vm-expert-tabs[role="tablist"]`):
  1. `bat-mach` — **Bắt Mạch** (`ExpertOverviewTab`)
  2. `la-so` — **Lá Số 12 Cung** (`PalaceEditorialSheet` + `MobilePalaceDeck` + `SelectedPalaceDrawer`)
  3. `chuyen-gia` — **Chuyên Gia (6C)** (`ExpertHandbookTab` + `StructuredPatternsPanel` + `ScholarlyXRayDrawer`)
  4. `hoi-chuyen-gia` — **Hỏi Chuyên Gia** (`ExpertQaTab` -> `POST /api/expert/ask`)
  5. `chon-ngay` — **Chọn Ngày Tốt** (`TrachNhatTab` -> `POST /api/trach-nhat`)
  6. `mo-rong` — **Mở Rộng** (`ExtendedToolsTab`: `Tứ Trụ Bát Tự & Lục Hào`, `Khảo Giờ Sinh (Định Bàn)`, `Hợp Bàn · Lưu Ảnh · Hồ Sơ`)
- **11 Serverless API Routes** + **AI Agent Discovery Routes** (`/agents`, `/skill.md`, `/llms.txt`, `/sitemap.xml`).

All E2E and UX audit suites operate as **strict opaque-box runners**:
- **Zero internal engine imports** (`@sovana/*`, `@vanmenh/*`, `api/_lib/*`) inside `apps/web/tests/e2e/**` or `ops/continuous-ux/**`.
- Interaction strictly via **real HTTP `fetch()`** and **Playwright Chromium DOM/pointer/keyboard/network/clipboard events** against either local `apps/web/scripts/serve-e2e.mjs` (`--serve` / ephemeral port on `127.0.0.1`) or a live URL (`--url <live_url>`).

---

## 2. Complete Feature Inventory (V1 Shipped + V2 Roadmap Mapped)

> **Mapping Note:** Workspace product requirements reside in `vanmenh/PRODUCT.md` (and `DESIGN.md`), V2 milestones reside in `tuvi-master/ROADMAP_V2_CLOUD_LOOP.md`, and cross-repo governance resides in `.agents/teamwork/ORIGINAL_REQUEST.md` (`V2-M1`..`V2-M7+`).

### 2.1 V1 Shipped Web UI Features (`V1-UI-01` .. `V1-UI-14`)

| Feature ID | Component / Module | Spec Mapping (`PRODUCT.md` / `ORIGINAL_REQUEST.md`) | Core Behavior & Invariants | E2E Coverage IDs |
|---|---|---|---|---|
| **V1-UI-01** | **Sticky Clean Header** (`App.tsx`: `.vm-clean-header`) | `PRODUCT.md` Jobs 1,4; `RUBRIC.md` Gate #3 | Brand seal (`命 VẬN MỆNH`), audio toggle, theme toggle, saved profile counter, desktop Hợp Bàn trigger, `/agents` & GitHub links. Zero WebGL/stepper/donate remnants. | `T1-R1-01`, `T2-R1-03`, `T4-01`, `T4-02` |
| **V1-UI-02** | **Dual Theme Engine** (`lib/theme.ts`, `theme.css`) | `DESIGN.md`; `RUBRIC.md` Gate #4 | Defaults to `hoang-giay` (`#FAF6EE` / `#1C1917`); toggles to `son-mai` (`#0E0B08` / `#F5EDE0`); persists `vanmenh.theme.v2`; updates `<meta name="theme-color">`, `colorScheme`, `.vm-theme-switching` frame flush. | `T1-R4-01`, `T1-R4-02`, `T2-R4-01..03`, `T3-01`, `T3-04` |
| **V1-UI-03** | **Sacred Audio Synth** (`lib/sacredAudio.ts`) | `PRODUCT.md` Tone; `DESIGN.md` | Web Audio Ngũ Cung synthesizer; defaults OFF (`'0'`); toggles `aria-pressed` & persists `vanmenh.sacredAudioEnabled.v1`; `0` console/AudioContext failures. | `T1-R1-05`, `T2-R1-04`, `T3-05`, `T4-01` |
| **V1-UI-04** | **Landing Hero & Quick Divination Bypass** (`App.tsx`) | `PRODUCT.md` Jobs 1,3 | One-sentence value proposition + `"Gieo Quẻ Hỏi Việc Ngay"` opens `mo-rong -> bazi-liuyao` with blank birth prompt (`"Khắc ngày giờ sinh"`). | `T1-R1-01`, `T4-02` |
| **V1-UI-05** | **Step 1 Birth Form & Presets** (`Step1Calibration.tsx`) | `PRODUCT.md` Job 1 | Starts blank (`#vm-fullname=""`, `#vm-year=""`); 3 presets (`saigon-1968`, `hue-1985-leap`, `hanoi-hcmc-1996`) + `"Xóa mẫu (nhập mới)"`; solar/lunar toggle; leap checkbox gating; date paste/shortcuts; `#vm-date-error`. | `T1-R3-01..03`, `T2-R3-01..02`, `T2-R3-05`, `T3-02`, `T4-04` |
| **V1-UI-06** | **Hold-to-Seal CTA & Solar Telemetry** (`Step1Calibration.tsx`) | `PRODUCT.md` Jobs 1,2 | Dual CTA for `EXACT_TIME` (`Xem lá số & luận giải ngay`, `Chưa chắc giờ sinh? Kiểm tra lại`), single CTA for `TIME_WINDOW` / `UNKNOWN` (`Tìm giờ sinh phù hợp`), True Solar Time, Shichen/term/contested-TZ banners. | `T1-R3-02`, `T3-05`, `T4-02`, `T4-03` |
| **V1-UI-07** | **Bi-Temporal Location Autocomplete** (`LocationAutocomplete.tsx`) | `PRODUCT.md` Job 1; `AGENTS.md` | Combobox (`role="combobox"`, `listbox`, `option`) searching 63 legacy, 34 post-2025, districts, islands; keyboard nav; quick-city pills; `currentLocation` Vincenty distance `>= 30 km`. | `T1-R3-04`, `T1-R3-05`, `T2-R3-03`, `T2-R3-04`, `T3-04`, `T3-08` |
| **V1-UI-08** | **Tab 1: `Bắt Mạch`** (`ExpertOverviewTab.tsx`) | `PRODUCT.md` Job 3 | TST/Lunar strip, Tâm Điểm 30s, Tử Huyệt alert (`Soi cung` drawer jump), 6 Khía Cạnh + citations, 3-Year Past Verification, 5+7 Palace Scores `/100`, 12-Month Fortune Wave SVG + `T1..T12` + Do/Don't + `INVARIANT_ONLY` safe fallback. | `T1-R1-02`, `T2-R1-05`, `T3-01`, `T3-07`, `T4-01`, `T4-02` |
| **V1-UI-09** | **Tab 2: `Lá Số 12 Cung`** (`PalaceEditorialSheet.tsx`, `MobilePalaceDeck.tsx`, `SelectedPalaceDrawer.tsx`) | `PRODUCT.md` Job 3 | Dual-silo toggle (`Nam Phái` / `Đẩu Số Toàn Thư`) + diff; Zoom `100%/125%/150%`; Lưu Niên selector; Desktop 4×4 `.laso-grid` + 4-path Tam Phương SVG; Mobile `Thẻ đọc dọc` (4+8 cards, `Trước`/`Tiếp`) <-> `Bảng 4×4`; `SelectedPalaceDrawer`; inline Share `#mask=1`. | `T1-R1-03`, `T1-R2-04`, `T2-R1-01`, `T3-07`, `T4-01`, `T4-04`, `T4-05` |
| **V1-UI-10** | **Tab 3: `Chuyên Gia (6C)` & X-Ray** (`ExpertHandbookTab.tsx`, `StructuredPatternsPanel.tsx`, `ScholarlyXRayDrawer.tsx`) | `PRODUCT.md` Jobs 2,3; `ORIGINAL_REQUEST.md` | 6 chapter quick-jump pills, 2-layer `CitationAccordion`, global source expand, 8 Đại Vận roadmap, 3-tier `StructuredPatternsPanel` + `Định Tạp Cục`, Print/Copy plain-text dossier, opt-in `ScholarlyXRayDrawer` (SHA-256, Hanzi, rarity %). | `T1-R1-04`, `T2-R4-02`, `T3-09`, `T4-01` |
| **V1-UI-11** | **Tab 4: `Hỏi Chuyên Gia`** (`ExpertQaTab.tsx`) | `PRODUCT.md` Job 3 | 7 Han-seal topic chips, personalized age-aware suggestions, `#vm-expert-question-input` (`2..600` chars), live `/api/expert/ask`, 4-paragraph master answer, `VM-*` code, history list (<=6), Print/Reset. | `T1-R1-04`, `T2-R1-04`, `T4-01`, `T4-02` |
| **V1-UI-12** | **Tab `Mở Rộng`** (`ExtendedToolsTab.tsx`, `BaziLiuyaoPanel.tsx`, `Step2Rectification.tsx`) | `PRODUCT.md` Jobs 2,3 | 3 sub-tabs: (1) Bát Tự 4 pillars + Dụng Thần + Đại Vận strip + Thần Sát & Lục Hào 3-coin/Mai Hoa cast + 6-line table; (2) Blind `Khảo Giờ Sinh` (`Khắc I..XII`, `0` Chi leaks, `>=80%` lock); (3) Pure-MIT Utilities (`Hợp Bàn`, `Xuất Ảnh`, `Hồ Sơ`, `Chia Sẻ`). | `T1-R1-06`, `T1-R2-03`, `T2-R1-03`, `T2-R1-05`, `T3-05`, `T4-03` |
| **V1-UI-13** | **Modals: `HopBanModal`, `RetinaPosterModal`, `SavedProfilesModal`** | `PRODUCT.md` Job 4; `RUBRIC.md` Gate #8 | 2-chart synastry (`HON_NHAN`/`HOP_TAC`); `1600×1200` SVG + `3200×2400` PNG poster export w/ base64 `LXGW WenKai TC` + `maskIdentity` + 0 star truncation; `localStorage` <=20 saved profiles; Pure-MIT zero-donate footer attribution + WebView copy fallback. | `T1-R4-03..05`, `T2-R4-03..05`, `T3-06`, `T4-01`, `T4-04`, `T4-05` |
| **V1-UI-14** | **URL State, Error Recovery & Print** (`urlState.ts`, `AppErrorBoundary.tsx`, `main.tsx`) | `PRODUCT.md` Job 4 | Zero-server-PII `#hash` sync (`#mask=1`, `#silo=`, `#realm=`, `#lock=`); `vite:preloadError` reload guard; `@media print` clean paper styling. | `T1-R5-05`, `T2-R1-02`, `T4-05` |

### 2.2 V1 Shipped Serverless APIs & Discovery (`V1-API-01` .. `V1-API-10`)

| API ID | Route & Implementation | Method & Limits | Security & Functional Contract | Server & E2E Coverage |
|---|---|---|---|---|
| **V1-API-01** | `GET /api/health` (`api/health.ts`) | `GET` | Preloads ephemeris, GIS, KB & bank; returns `{ ok: true, version, timestamp }`, `no-store`, `nosniff`, `DENY`, `no-referrer`; `405` on wrong method. | `tests/server/api-handlers.test.ts`, `T1-R5-01`, `T2-R5-02` |
| **V1-API-02** | `GET /api/thien-thoi` (`api/thien-thoi.ts`) | `GET` | Vietnam UTC+7 astronomical now: `solarDate`, `lunarDate`, Can Chi, `solarTerm`, `shichenLabel`, `auspiciousGuidanceVi`. | `tests/server/api-handlers.test.ts`, `T1-R5-01`, `T2-R5-02` |
| **V1-API-03** | `GET /api/locations` (`api/locations.ts`) | `GET`, `q<=120`, `limit 1..20` | Bi-temporal 63↔34 + islands lookup; strips `searchTokens`; `400` on invalid `limit`/control chars. | `tests/server/api-handlers.test.ts`, `T1-R5-02`, `T2-R5-01`, `T2-R5-04` |
| **V1-API-04** | `POST /api/calendar/convert` (`api/calendar/convert.ts`) | `POST`, 32 KB | Bidirectional `solar-to-lunar` & `lunar-to-solar` (`VN_HISTORICAL`/`VN_UTC7`/`CN_UTC8`), leap months, `400` on invalid leap/day/range, `413` >32 KB. | `tests/server/api-handlers.test.ts`, `T1-R2-05`, `T2-R2-02`, `T2-R5-01` |
| **V1-API-05** | `POST /api/chart/bundle` (`api/chart/bundle.ts`) | `POST`, 32 KB | Full `WebFullBundle` (`12` palaces, `bazi`, `liuyao`, `expertReport`); `VM-` -> `KBR-`; `INVARIANT_INTERSECTION` zero Chi leak; `0` `rawRules`/`compiledBank`. | `tests/server/api-handlers.test.ts`, `chart-corpus.test.ts`, `T1-R2-01..03`, `T2-R2-01..05` |
| **V1-API-06** | `POST /api/expert/ask` (`api/expert/ask.ts`) | `POST`, 32 KB | 7-topic Q&A (`questionText` `2..600` chars); scans future years via `castZiweiChart`; `INVARIANT_ONLY` branch; `400`/`405`/`413`. | `tests/server/expert-qa.test.ts`, `T1-R2-06`, `T2-R5-01`, `T2-R5-02` |
| **V1-API-07** | `POST /api/rectification/{init,step}` (`api/rectification/*.ts`) | `POST`, 32 KB | Stateless Bayesian posterior over 12 branches; locks at `>= 80%` & `>= 3×` #2; `0` Chi leaks & `0` `likelihoodMatrixMicro` leaks. | `tests/server/rectification-engine.test.ts`, `T1-R5-03`, `T4-03` |
| **V1-API-08** | `POST /api/hop-ban` (`api/hop-ban.ts`) | `POST`, 32 KB | Deterministic 5-pillar synastry (`honNhan` + `hopTac`, `15..99` score) + 8 cross Phi Hóa flights; handles identical A===B safely. | `tests/server/api-handlers.test.ts`, `T1-R2-06`, `T2-R2-05`, `T2-R5-02` |
| **V1-API-09** | `GET/HEAD/POST/OPTIONS /api/agent` (`api/agent.ts`) | `GET/HEAD/POST/OPTIONS`, 16 KB, 25 rpm | CORS `*`; manifest `GET` & `HEAD` (`200`); `204` `OPTIONS`; `POST` `chart`/`synastry`/`iching`/`ask` JSON (`<12 KB`) & `text/markdown`; SHA-256 verification; `400`/`405`/`413`/`429`. | `tests/server/agent-oracle.test.ts`, `T1-R5-06`, `T2-R5-07`, `T4-07` |
| **V1-API-10** | **Static Agent Discovery & Routing** (`vercel.json`, `serve-e2e.mjs`) | `GET` static | `/agents`, `/skill.md` (`text/markdown`), `/llms.txt` (`text/plain`), `/sitemap.xml` (`application/xml`), `/audio/silence.wav`; CSP `script-src 'self'`; `.map` blocked (`404`). | `tests/server/agent-oracle.test.ts`, `serve-e2e.test.ts`, `T1-R5-06`, `T2-R5-05` |
| **V2-API-11** | `POST /api/trach-nhat` (`api/trach-nhat.ts`) | `POST`, 32 KB, 60 rpm | Personalized *Trạch Nhật* (12 Trực, 28 Tú, Hoàng/Hắc Đạo day & 6 hours, birth clash filter, max 93-day range, `sha256`); `400`/`405`/`413`/`429`. | `tests/server/trach-nhat.test.ts`, `V2-M3-01`, `V2-M3-02` |

### 2.3 V1 Engine, KB & Security Invariants (`V1-ENG-01` .. `V1-ENG-05`)

| Engine ID | Package / Module | Exact Mathematical & Security Invariants |
|---|---|---|
| **V1-ENG-01** | `@sovana/geo-time` | Years `1900..2100`; pre-1975 South VN `UTC+8` (`28_800s`) vs North `UTC+7` (`25_200s`); 1945–1954 contested TZ; VN vs CN lunar divergence (`2006-08-31`, `1985-04-16`); Shichen `<=900s`, Solar Term `<=600s`; Late Tý `23:00+`; Vincenty `>= 30_000m`. |
| **V1-ENG-02** | `@sovana/kernel` (`ziwei.ts`, `sihua.ts`) | 109 stars across 12 palaces; `PHA_TOAI_NAM_PHAI_MOD3 = [9,1,5]` vs `[5,1,9]`; `Văn Xương` at Dậu = `Bình`; 12 Bác Sỹ stars; 6 Canh Tứ Hóa tuples; Tự Hóa & Phi Tinh; `0` `"giao际"` typo. |
| **V1-ENG-03** | `@sovana/kernel` (`bazi.ts`, `liuyao.ts`) | Bát Tự 4 pillars, hidden stems `weightBps`, 10 Gods, `dayMasterScoreBps`, Điều Hậu, Phù Ức/Thông Quan Dụng Thần, Khởi Đại Vận, Thai Nguyên, Mệnh Cung, Thần Sát; Lục Hào 64 hexagrams, Phục Thần, Thế/Ứng, Lục Thú, Tuần Không, Nguyệt Phá. |
| **V1-ENG-04** | `@vanmenh/kb` & `@vanmenh/rectification-bank` | KB `>= 550` rules (`579` V1), every chunk `< 260,000 B`, acyclic DAG; Rectification Bank `>= 48` questions (`12 × 4` cohorts), `0` Địa Chi leaks, `1_000_000` column sums, `3..5`-step convergence. |
| **V1-ENG-05** | HTTP Security, Rate Limit & Bundle (`api/_lib/*`, `vite.config.ts`) | `x-vercel-forwarded-for` > `x-real-ip` > `x-forwarded-for`; FIFO eviction >5,000 buckets; streaming `413`; prototype-pollution immunity (`__proto__`); `index-*.js < 280,000 B`; `0` `.map` files; `0` Three.js/`@react-three` artifacts. |

### 2.4 V2 Cloud Loop Milestones (`V2-M1` .. `V2-M7+`, Gated Behind `--v2`)

| Milestone | Spec Reference | Target Surface | Opaque-Box Acceptance Criteria (`--v2`) | V2 E2E IDs |
|---|---|---|---|---|
| **V2-M1** | `ROADMAP_V2_CLOUD_LOOP.md`, `ORIGINAL_REQUEST.md` | `'bac-phai-phi-tinh'` Silo + 6 *Canh Tứ Hóa* + *Tự Hóa Ly Tâm/Hướng Tâm* + *Lai Nhân Cung* + *Lộc Tùy Kỵ Đi* | Selecting `bac-phai-phi-tinh` in UI (`Lá Số 12 Cung` / URL `#silo=bac-phai-phi-tinh` / `/api/chart/bundle` / `/api/agent`) renders distinct Phi Cung / Tự Hóa overlays & 6 Canh selector without regressing `nam-phai` or `toan-thu`. Python lockstep `0` mismatches. | `V2-M1-01`, `V2-M1-02` |
| **V2-M2** | `ROADMAP_V2_CLOUD_LOOP.md`, `ORIGINAL_REQUEST.md` | Bát Tự *Hợp–Xung–Hình–Hại–Phá* & *Cách Cục* + Lục Hào *Dụng/Nguyên/Kỵ/Cừu Thần*, *Hóa Tiến/Thoái/Hồi Đầu Khắc*, *Ứng Kỳ* | Tab 5 `Mở Rộng -> Tứ Trụ Bát Tự & Lục Hào` & `/api/chart/bundle` surface branch interactions, Cách Cục, and full Lục Hào spirit roles + timing on desktop & `375×812` mobile (`0px` overflow, Axe AA `0`). | `V2-M2-01`, `V2-M2-02` |
| **V2-M3** | `ROADMAP_V2_CLOUD_LOOP.md`, `ORIGINAL_REQUEST.md` | *Trạch Nhật Cá Nhân Hóa* (`POST /api/trach-nhat` + *Chọn Ngày Tốt* UI + `12 Trực`, `28 Tú`, `Hoàng/Hắc Đạo`, birth clash filter) | `POST /api/trach-nhat` validates activity category & bounded date range (`400` on oversized/invalid range, `405`, `413`, security headers); UI tab/panel renders scored days + auspicious Shichen hours (`>= 44×44px`, WCAG AA). | `V2-M3-01`, `V2-M3-02`, `V2-M3-03` |
| **V2-M4** | `ROADMAP_V2_CLOUD_LOOP.md`, `ORIGINAL_REQUEST.md` | KB Scaling (`579 -> 1,500+` rules across all 12 palaces incl. `Huynh Đệ`, `Tử Tức`, `Nô Bộc`, `Phụ Mẫu`), `100k` rarity calibration, `48 -> 96+` age-tiered questions | `/api/chart/bundle` reports `totalKbRulesLoaded >= 1500` & `totalQuestionsLoaded >= 96`; all 12 palaces display matched rules in `SelectedPalaceDrawer`; `ScholarlyXRayDrawer` surfaces rarity `%`; `0` Địa Chi leaks; all KB chunks `< 260 KB`. | `V2-M4-01`, `V2-M4-02` |
| **V2-M5** | `ROADMAP_V2_CLOUD_LOOP.md`, `ORIGINAL_REQUEST.md` | 100-Year *Đại Vận* 10-Cycle Scrubber, 3-Mode *Hợp Bàn* (`CHA_ME_CON_CAI`), *Lục Hào* Journal (`localStorage` + JSON export/import) | Interactive 10-decade timeline updates `ĐV.Mệnh`/`ĐV.Tứ Hóa` tags cleanly; `HopBanModal` & `POST /api/hop-ban` support `CHA_ME_CON_CAI` parent-child analysis; Lục Hào Journal persists outcome notes across reload and rejects malformed/XSS JSON imports. | `V2-M5-01`, `V2-M5-02`, `V2-M5-03` |
| **V2-M6** | `ROADMAP_V2_CLOUD_LOOP.md`, `ORIGINAL_REQUEST.md` | Unified `sovana-*` `0.3.0`, Offline-First PWA (`manifest.webmanifest`, `sw.js`), Multi-Page Printable Archival Dossier | Valid `/manifest.webmanifest` + `/sw.js` registers cleanly, static shell reloads offline (`context.setOffline(true)`), `/api/*` bypasses SW cache (`no-store`); `@media print` expands all core dossier sections cleanly without interactive chrome. | `V2-M6-01`, `V2-M6-02`, `V2-M6-03` |
| **V2-M7+** | `ORIGINAL_REQUEST.md` Loop item 3 | Continuous Performance, Accuracy, Fuzzing & DX Upgrades | Property-based / fuzz API resilience, zero-regression bundle `< 280 KB`, cold-boot & P95 API latency budgets, and expanded divination modules audited under same 4-tier opaque-box gates. | Deferred post-`V2-M6` (unallocated in `v2-suite.mjs`; `15` `V2-M1..M6` specs implemented) |

---

## 3. Four-Tier Opaque-Box Testing Methodology

Every feature domain `R1..R5` MUST maintain **strict minimum test depth** across all four tiers:

### Tier 1 — Category-Partition (`>= 5` Distinct Equivalence Partitions per Feature)
Tests representative functional categories end-to-end across UI and API without mocking kernel calculations:
- **R1 (`6` tests — `T1-R1-01..06`):** Landing Hero + Quick Divination, Tab 1 `Bắt Mạch`, Tab 2 `Lá Số 12 Cung` + `SelectedPalaceDrawer`, Tab 3 `Chuyên Gia (6C)` + Tab 4 `Hỏi Chuyên Gia`, Sacred Audio toggle + persistence, Tab 5 `Mở Rộng` 3 sub-tabs.
- **R2 (`6` tests — `T1-R2-01..06`):** Bundle <-> UI parity, `Phá Toái [9,1,5]` & `"Đắc"` KB grounding & `0` `"giao际"`, Bát Tự 4 pillars + Dụng Thần + Thần Sát, Dual-silo toggle + diff, `/api/calendar/convert` solar↔lunar, `/api/expert/ask` (7 topics) + `/api/hop-ban`.
- **R3 (`5` tests — `T1-R3-01..05`):** Blank form + presets + live lunar telemetry, 3 birth-time certainty modes + Shichen readout, Lunar leap checkbox gating (`1985-02-27`), Location autocomplete 63↔34 + spacing, Current location Vincenty migration telemetry.
- **R4 (`5` tests — `T1-R4-01..05`):** `hoang-giay` default + `son-mai` toggle (`vanmenh.theme.v2`), theme persistence across reload & all steps/tabs, all modals/drawers WCAG AA in both themes, Pure-MIT zero-donate attribution in both themes, Poster modal (`LXGW WenKai TC` + 12-palace minor-star completeness + `.PNG`/`.SVG`).
- **R5 (`6` tests — `T1-R5-01..06`):** `/api/health` + `/api/thien-thoi`, `/api/locations` (`63↔34` + islands + no `searchTokens`), `/api/rectification/{init,step}` (`0` Chi/bank leaks), Built bundle security (`< 280 KB`, `0` `.map`, `0` Three.js, `0` leaks), Same-origin zero-external-network isolation, `/api/agent` (`GET`/`HEAD`/`OPTIONS`/`POST` JSON & Markdown) + `/skill.md` + `/llms.txt`.

### Tier 2 — Boundary Value Analysis + Negative Inputs (`>= 5` Edge/Negative Cases per Feature)
Tests extreme valid limits, invalid inputs, security boundaries, and failure modes:
- **R1 (`5` tests — `T2-R1-01..05`):** Mobile `MobilePalaceDeck` mod-12 wrap + `Bảng 4×4` toggle, `prefers-reduced-motion: reduce`, `375×812` & `390×844` overflow check, rapid audio toggles + `ExpertQaTab` min/max (`< 2` / `600` chars) validation, `INVARIANT_INTERSECTION` zero-Chi-leak UI across Tabs 1–5 + `/api/chart/bundle` wire cleanliness.
- **R2 (`5` tests — `T2-R2-01..05`):** 2006 leap policies (`keep`/`split-15`/`next-month`), 1985-04-16 `VN_HISTORICAL` vs `CN_UTC8` divergence, `23:30` `lateZiPolicy` (`next-day` vs `current-day`), ephemeris bounds `1900-01-31` & `2100-12-31`, 1968 Sài Gòn `UTC+8` vs Hà Nội `UTC+7` + identical `personA===personB` `/api/hop-ban`.
- **R3 (`5` tests — `T2-R3-01..05`):** Invalid dates (`31/02/2000`, `29/02/2001`, `32`, month `13`) + disabled CTA, out-of-range years (`1898`/`2101`) clamp on blur, autocomplete empty/unaccented/unknown/`<script>` XSS safety, keyboard `ArrowDown`/`ArrowUp`/`Escape`/`Enter`, `00:00`/`23:59` & `"99"` blur clamp.
- **R4 (`5` tests — `T2-R4-01..05`):** Mobile `375×812` Axe AA + touch targets in both themes, Desktop `1440×900` reading typography (`>= 16px`, line-height `>= 1.7`) + Axe AA in `Chuyên Gia (6C)`, rapid theme switch mid-modal, Pure-MIT policy zero VietQR/Ko-fi prompts & clean footer in both themes, Poster `3200×2400` PNG export in both themes.
- **R5 (`7` tests — `T2-R5-01..07`):** `400` malformed JSON/bad bounds/control chars/`/api/expert/ask` bad input, `405` + `Allow` across all 10 endpoints + `/api/expert/ask` control-char `400`, `413` oversized payload (`> 32 KB` & `> 16 KB`), `429` burst with `Retry-After` isolated via `x-vercel-forwarded-for: 198.51.100.42` (in `--serve` mode) so `127.0.0.1` is not poisoned for Tier 3/4, `.map`/KB/ephemeris path probes (`404` or leak-free SPA fallback), prototype pollution (`__proto__`/`constructor`) raw JSON resilience, `/api/agent` bad action/coins/ISO/length `400` + `429`.

### Tier 3 — Pairwise Multi-Factor Combinatorial Matrix (`9` Cases — `T3-01..T3-09`)
Covers orthogonal interactions across:
- `Theme (hoang-giay × son-mai)` × `Viewport (375×812 × 1440×900)`
- `Calendar (solar × lunar × VN_HISTORICAL × VN_UTC7 × CN_UTC8)` × `Silo (nam-phai × toan-thu [+ V2 bac-phai-phi-tinh])`
- `Certainty (EXACT_TIME × TIME_WINDOW × UNKNOWN)` × `5 Tabs` × `Async AbortController race guards`

### Tier 4 — Real-World Multi-Step Scenarios (`7` Cases — `T4-01..T4-07`)
End-to-end user and external AI agent personas exercising complete sessions from cold boot to export/reload.

---

## 4. Opaque-Box Runner Semantics, Chromium Resolution & Hard Gates

### 4.1 Target & Browser Resolution
- **Server Resolution (`resolveTarget`):**
  - Default local run spawns `node apps/web/scripts/serve-e2e.mjs --port <ephemeral>` serving production-built `apps/web/dist` plus `esbuild`-compiled Vercel handlers for all 10 routes (`--url <live>` skips local spawn and targets a live preview/prod URL).
- **Chromium Executable Resolution (`resolveChromiumExecutable`):**
  Checks in deterministic fallback order (used identically in `tiers/_helpers.mjs`, `ops/continuous-ux/audit-live.mjs`, and `ops/continuous-ux/audit-3d-sanctuary.mjs`):
  1. `process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`
  2. `process.env.CHROME_EXECUTABLE`
  3. `chromium.executablePath()`
  4. `PLAYWRIGHT_BROWSERS_PATH` and platform default Playwright cache (`~/.cache/ms-playwright` on Linux, `%LOCALAPPDATA%/ms-playwright` on Windows), scanning `chromium-*` and `chromium_headless_shell-*` across `chrome-linux64/chrome`, `chrome-linux/chrome`, `chrome-headless-shell-linux64/chrome-headless-shell`, `chrome-headless-shell-linux/chrome-headless-shell`, `chrome-win64/chrome.exe`, `chrome-headless-shell-win64/chrome-headless-shell.exe`
  5. System browsers: `/usr/bin/google-chrome`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`

### 4.2 Non-Negotiable Hard Gates (Full Strength — Never Weakened)

| Gate | Exact Threshold | Enforcement Location |
|---|---|---|
| **1. Zero Horizontal Overflow** | `document.documentElement.scrollWidth <= window.innerWidth` (`<= 0px`) on `1440×900`, `375×812`, `390×844` | `_helpers.mjs`, `audit-live.mjs`, `audit-3d-sanctuary.mjs` |
| **2. WCAG 2.1 AA (`@axe-core/playwright`)** | `0` `critical` or `serious` violations (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) after animations settle (`opacity >= 0.99`) | `_helpers.mjs`, `audit-live.mjs` |
| **3. Touch Targets Floor** | Every visible interactive control `>= 43.5×43.5px` (checked at full strength — any `< 43.5px` CSS/JSX regression MUST fail loudly!) | `_helpers.mjs`, `audit-live.mjs` |
| **4. Zero External Network Leaks** | `0` requests outside `targetOrigin`, `data:`, `blob:` (`fonts.googleapis.com` / `fonts.gstatic.com` aborted & recorded as failure) | `_helpers.mjs`, `audit-live.mjs` |
| **5. Zero Forbidden Jargon / Leaks** | `0` default jargon (`sha-256`, `retina`, `xuất ảnh retina`, `sảnh 3d` check / `de440s`, `wgs-84`, `vincenty`, etc.), `0` raw enums, `0` UI emojis, `0` paywalls, `0` `VM-CT-`/`VM-PT-` leaks | `_helpers.mjs`, `audit-live.mjs`, `tests/server/*` |
| **6. Bundle Budget & 3D Removal** | `index-*.js < 280,000 B`, `0` `.map` files, `0` Three.js / `@react-three` chunks or bundle references, `0` proprietary chunks | `_helpers.mjs` (`assertBuiltBundleSecurity`), `tests/server/bundle-security.test.ts` |
| **7. API Contract & Rate Limit** | `200` across 10 endpoints + `/skill.md` + `/llms.txt`; `400`/`405`/`413`; `429` + `Retry-After` (isolated `x-vercel-forwarded-for` in `--serve` mode) | `_helpers.mjs`, `tier2-boundaries.mjs`, `audit-live.mjs` |
| **8. `impeccable detect`** | `npx --no-install impeccable detect --json apps/web/src` (and live `--viewport 375x812` / desktop when available) must exit `0` (`0` findings) | `ops/continuous-ux/WORKFLOW.md` (standalone CLI gate; not invoked inside `audit-live.mjs`) |

> **Verified VM Status (`impeccable` `4.13.2`):** Runs cleanly offline via `npx --no-install impeccable detect --json apps/web/src` with zero `package.json` / `pnpm-lock.yaml` dependency changes. On baseline `b190441`, static scan exits `2` reporting `2` `side-tab` warnings in `apps/web/src/styles/theme.css:3109` & `3333` (`border-left: 3px solid var(--vermilion-anchor)`), surfaced cleanly for downstream UI resolution.

### 4.3 `--v2` Milestone Separation & CLI Arguments
- Both `apps/web/tests/e2e/vanmenh.e2e.mjs` and `apps/web/tests/e2e/tiers/index.mjs` **ignore standalone `'--'`** forwarded by `pnpm test:e2e -- ...` and share strict flag validation (rejecting unknown flags, invalid `--tier`, or empty `--v2=` / `--v2-only=` filters).
- Passing `--list`, `--json`, `--tier`, `--server`, or `--v2-only` to `vanmenh.e2e.mjs` delegates directly to `tiers/index.mjs` (`runTiersCli`).
- **Default (`pnpm test:e2e`):** Executes V1 smoke + Tier 1–4 V1 suite ONLY (`v2-suite.mjs` is NOT executed). Guarantees `pnpm test:e2e` validates shipped V1 contracts cleanly without failing on unbuilt V2 milestones.
- **V2 Activation (`pnpm test:e2e -- --v2` or `--v2=m1,m3,m5`):** Runs the opaque-box `v2-suite.mjs` milestone checks (`V2-M1` through `V2-M6`, or filtered milestones), either via `tiers/index.mjs --v2` or delegated from `vanmenh.e2e.mjs --v2`.

---

## 5. Exact Directory Layout & Execution Commands

```text
vanmenh/
├── TEST_INFRA.md                           # This test infrastructure specification
├── package.json                            # Root scripts: validate:data, typecheck, test, build, test:e2e, audit:live
├── apps/web/
│   ├── scripts/serve-e2e.mjs               # Production static + 11-route esbuild API server
│   └── tests/e2e/
│       ├── vanmenh.e2e.mjs                 # Primary V1 smoke + desktop/mobile/reduced-motion + --v2 delegation
│       ├── acceptance-ux.e2e.mjs           # Delegates to tiers/index.mjs (Tier 1–4 UX acceptance)
│       └── tiers/
│           ├── index.mjs                   # 4-tier CLI orchestrator (--tier, --v2, --list, --json, --url)
│           ├── _helpers.mjs                # Shared opaque-box browser/API helpers + assertBuiltBundleSecurity()
│           ├── tier1-features.mjs          # Tier 1 Category-Partition (>=5 cases per feature R1..R5)
│           ├── tier2-boundaries.mjs        # Tier 2 BVA & Negative Inputs (>=5 cases per feature R1..R5)
│           ├── tier3-pairwise.mjs          # Tier 3 Pairwise Combinatorial Matrix
│           ├── tier4-journeys.mjs          # Tier 4 Real-World User & Agent Journeys
│           └── v2-suite.mjs                # Cleanly isolated V2-M1..V2-M6 opaque-box checks (--v2 only)
├── tests/
│   ├── differential/                       # Engine cross-check & KB/Bazi/Ziwei differential Vitest suites
│   ├── golden/                             # Golden deterministic test vectors
│   └── server/                             # Vercel handler, agent-oracle, trach-nhat, bundle-security, 200-chart corpus, serve-e2e tests
└── ops/continuous-ux/
    ├── WORKFLOW.md                         # 15-minute continuous UX & audit protocol
    ├── RUBRIC.md                           # 25-point UX Rubric + 8 Non-Negotiable Hard Gates
    ├── BACKLOG.md                          # Prioritized UX improvement queue
    ├── CYCLE_LOG.md                        # Historical cycle audit log
    ├── audit-live.mjs                      # Live/local Paper Sanctuary + 11-API + Bundle + Axe + Pure-MIT auditor (impeccable runs standalone per WORKFLOW.md)
    └── audit-3d-sanctuary.mjs              # Post-b190441 Paper Sanctuary Landing, Bắt Mạch & Lá Số 12 Cung layout, contrast & 0-WebGL auditor
```

### Companion `sovana/` Verification Gates (`ORIGINAL_REQUEST.md` / `AGENTS.md`)
Whenever changes touch core astronomical, GIS, Ziwei, Bát Tự, Lục Hào, or Trạch Nhật engines in `/home/antigravity/sovana-lab/sovana`, all companion gates must also pass:
- `pnpm --dir /home/antigravity/sovana-lab/sovana build`
- `pnpm --dir /home/antigravity/sovana-lab/sovana typecheck`
- `pnpm --dir /home/antigravity/sovana-lab/sovana test`
- `pnpm --dir /home/antigravity/sovana-lab/sovana validate:plugin`
- `pnpm --dir /home/antigravity/sovana-lab/sovana verify:packed`
- `pnpm --dir /home/antigravity/sovana-lab/sovana verify:lockstep` (`0` SHA-256 mismatches TS ↔ Python)
- `uv --directory /home/antigravity/sovana-lab/sovana run ruff check python`
- `uv --directory /home/antigravity/sovana-lab/sovana run pytest`
