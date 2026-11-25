# Vận Mệnh — Continuous UX & Quality Audit Rubric

**Purpose:** Evaluate the live Vận Mệnh production web application (`https://vanmenh-jade.vercel.app`) from the perspective of an everyday Vietnamese first-time visitor arriving on mobile (`375×812` Zalo, Messenger, Safari, Chrome) or desktop (`1440×900`), while enforcing the design constitution in `PRODUCT.md`, `DESIGN.md`, and `.agent/rules/anti-ai-slop-design.md`.

---

## 1. Scoring Matrix (5 Axes × 1–5 Points = 25 Points Max)

- **Target Passing Score:** `>= 21.0 / 25` on both `mobile` (`375×812`) and `desktop` (`1440×900`).
- **Cycle 0 Baseline (Pre-M1):** `9.5 / 25` (Mobile), `12.0 / 25` (Desktop).

| Axis | 1 (Poor / Overwhelming) | 3 (Acceptable / Functional) | 5 (Exemplary / Customer-First) | Cycle 0 (M / D) |
|---|---|---|---|---|
| **1. First-Screen Clarity & Value Prop** | Mobile header `> 220px`; birth form pushed below fold (`y >= 812`); visitor unsure what the page does or where to start. | Form visible above fold on desktop only, or value proposition / primary CTA ambiguous on mobile. | Mobile `header.vm-header <= 140px`; `#step1-form-heading` `y < 812` on both mobile & desktop; desktop Step 1 `EXACT_TIME` primary CTA bottom `y + height < 900`; immediate 1-sentence value prop. | `1.5` / `2.5` |
| **2. Visual Hierarchy & Progressive Disclosure** | Sample showcase, 12-ring polar chart, advanced fields, and scholarly telemetry all dumped simultaneously on Step 1. | Advanced options collapsed, but heavy chart/citation noise still competes with the primary birth form. | Essential 4 fields first; `"Tùy chọn nâng cao"` collapsed by default; full 12-ring chart deferred to Step 3 (with optional peek); Step 3 opens with 60-second summary + 12-month timeline; scholarly telemetry isolated in opt-in `ScholarlyXRayDrawer`. | `2.0` / `2.5` |
| **3. Cognitive Load & Calmness (R2 & Anti-AI-Slop)** | Dense 30+ controls on first screen; nested card boxes; generic SaaS gradients, emojis, or side-tab border stripes. | Clean Dó paper palette, but long walls of ungrouped text or uneven spacing rhythm create fatigue. | Serene Mineral Dó paper (`#F3F2F0` / `#FCFBF8`), Sumi ink (`#15181E`), Chu Sa seal (`#C83219`), `16px / 1.65` line-height, `<= 68ch` reading measure, `0` AI-slop, GPU-only `motion/react` honoring `prefers-reduced-motion`. | `1.5` / `2.0` |
| **4. Plain-Language Vietnamese Copy** | Engineering/academic jargon (`Xuất Ảnh Retina`, `Retina 2x`, `DE440s`, `WGS-84`, `Vincenty`, `Định Bàn Mù`, `QĐ 121-CP`, `#hash`, `SHA-256`) or raw enums leaked in default UI. | Primary buttons translated, but minor technical terms or raw enums leak in secondary cards or `.TXT` exports. | `0` forbidden jargon terms and `0` raw calendar/status enums in default UI and plain-text exports; warm everyday Vietnamese (`Xem lá số & luận giải ngay`, `Tìm giờ sinh phù hợp`, `Lưu ảnh`, `Chia sẻ`). | `2.0` / `2.0` |
| **5. Mobile Zalo/Messenger Ergonomics, Task Flow & VietQR** | Horizontal overflow; `< 44×44px` tap targets; confusing CTA branching; missing/broken VietQR or paywall/gating banners; clipboard failures in WebViews. | Core flow works on desktop Chromium, but minor mobile tap-target, WebView clipboard fallback, or social OG link-preview gaps remain. | Single clear CTA per birth-time certainty mode; `0px` overflow; all interactive controls (including 12 `svg [role="button"]` palace wedges) `>= 44×44px`; resilient clipboard fallback; crisp OG link previews; MB Bank VietQR (`NGUYEN THANH THE`, `0834310806`) visible & non-blocking with `0` paywalls. | `2.5` / `3.0` |
| **Total** | | | **Target `>= 21.0 / 25`** | **`9.5`** / **`12.0`** |

---

## 2. Non-Negotiable Hard Gates (Pass / Fail)

Every autonomous improvement cycle MUST pass **all 8 Hard Gates** before deploying or marking a cycle `PASS`:

1. **Live HTTP & Runtime Health:** Initial `GET /` and `GET /donate/mb-vietqr.jpg` return `HTTP 200`; `0` `console.error`, `0` uncaught `pageerror`, `0` failed requests, `0` origin `HTTP >= 400` responses, `0` external Google Font requests, and local `@fontsource` fonts (`Newsreader`, `Be Vietnam Pro`, `JetBrains Mono`) loaded.
2. **Zero Horizontal Overflow:** `document.documentElement.scrollWidth <= window.innerWidth` on both `375×812` mobile and `1440×900` desktop across Step 1 and Step 3.
3. **Touch Target Minimum (`>= 44×44px`):** Every visible interactive control (`button`, `input`, `select`, `textarea`, `[role="tab"]`, `[role="button"]`, `a[href]`, `svg a`, `svg button`, `svg [role="button"]`, including all 12 wedges in `svg[viewBox="0 0 640 640"]`) measures `>= 43.5×43.5px` (excluding native checkboxes wrapped in a `>= 44×44px` `<label>`).
4. **WCAG AA Accessibility (`@axe-core/playwright`):** `0` `critical` or `serious` violations under `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` across Step 1, Footer Donate Modal, and Step 3 on both mobile and desktop (evaluated after `motion/react` animations settle to `opacity >= 0.99`).
5. **Zero Default-View Jargon, Raw Enums, or UI Emojis:** `0` forbidden jargon terms (`sha-256`, `stratum`, `axiom silo`, `church-rosser`, `millibits`, `xuất ảnh retina`, `retina 2x`, `de440s`, `wgs-84`, `vincenty`, `định bàn mù`, `mỏ neo khách quan`, `qđ 121-cp`, `giao thoa bất biến`, `#hash`), `0` raw calendar enums (`VN_HISTORICAL`, `VN_UTC7`, `CN_UTC8`), and `0` Unicode UI emojis in default views (excluding opt-in `ScholarlyXRayDrawer`).
6. **Impeccable Anti-Slop Gates:** Both static source scan (`npx impeccable detect apps/web/src`) and live rendered DOM scan (`npx impeccable detect <url>` and `--viewport 375x812`) exit `0`.
7. **Bundle Budget (`< 280,000 bytes`):** Production Vite build main JS chunk (`apps/web/dist/assets/index-*.js`) stays strictly `< 280,000` bytes (`280 KB` decimal ceiling, matching `build` budget).
8. **Free Access & VietQR Integrity:** `0` paywall or gated-tier prompts; both Footer Donate Modal (`[data-testid="donate-trigger"]`) and Step 3 inline `section.vm-donate-card` render `img[src*="vietqr"]` (`complete === true && naturalWidth > 0`), `MB Bank`, `NGUYEN THANH THE`, `0834310806`, and a `>= 44×44px` `Sao chép số tài khoản` button.
