# Design Spec: Vận Mệnh — Mobile-First Readability & Free Deterministic Expert Reading Overhaul

- **Date:** 2026-11-28
- **Status:** Draft (pending user approval)
- **Workspace:** `e:\tuvi-master\vanmenh` (`apps/web`, `api`, `packages/*`)
- **Chosen Approach:** Approach 1 — Pure Deterministic Narrative Synthesis Engine (0đ operating cost, zero hallucination, 100% free forever)

---

## 1. Intent & The Why

User feedback from reading their own real chart on the live site (`https://vanmenh-tuvi.vercel.app`) surfaced a sharp contrast:
- **What works and MUST be preserved:** 100% free access, accurate deterministic astronomy & star placement (109 stars, True Solar Time, Vietnam/China lunar calendar, Nam Phái + Toàn Thư + Bát Tự + Lục Hào), and **clear, traceable classical source citations**.
- **What fails today:**
  1. **Unreadable on mobile phones:** The app defaults to dark lacquer (`son-mai`, `#110D0A`), wraps every screen in a heavy "5 cõi Tĩnh Thất 3D" split layout (`SacredSanctuaryCanvas`, `NgocLuAstrolabe3D`, `KimSachPalaceOrbit3D`, `ThienThoiThresholdOverlay`), and forces small stacked controls above cramped reading panels.
  2. **Superfluous 3D:** Three.js WebGL scenes add ~600 KB of vendor bundle weight, GPU/battery drain, and screen clutter while contributing nothing to understanding one's chart.
  3. **Incomprehensible reading output ("đọc 1 hồi xong chả hiểu cái gì cả"):** `Step3Synthesis` currently renders 15–30 disconnected rule fragments (`01`, `02`, `03`...) from `kb/vanmenh_rules.json` in stiff Sino-Vietnamese prose without answering what the chart actually means for the person's life, current age, current Đại Hạn, or concrete decisions. `ExecutiveSummaryCard` only stitches generic boilerplate with `items[0].actionableAdviceVi`.
  4. **Missing "Luận Giải Chuyên Gia" (Expert Reading) & Interactive Q&A:** Reference products (`thienbantuvi.io.vn` and `tuvivansu.com` mobile screenshots) succeed because they guide ordinary readers through a clear **Diagnostic → Verification → Deep Handbook → Targeted Q&A** flow in plain Vietnamese, with warm readable mobile cards — but lock the deep chapters, months 3–12, and Q&A behind paywalls (39k–169k VND or coins).

**Mission:** Rebuild Vận Mệnh's UI and synthesis layer so an ordinary Vietnamese reader on a `390px` phone screen immediately understands their chart within 30 seconds, trusts it via 3-year past verification, can read a full 6-chapter Expert Handbook and ask targeted topic/life questions — **100% free, 0% hallucination, with every claim linked to its exact stars and classical sources**.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Mobile-first paper readability:** Default to warm ivory parchment (`hoang-giay`: `#FAF6EE` canvas, `#FFFDF9` cards, `#1C1917` deep charcoal ink, `#991B1B` vermilion accents, `#9A6F22` antique gold) with optional dark mode (`son-mai`) toggle. Body prose at `16px–17px`, `line-height: 1.75–1.8`, generous padding, zero horizontal overflow from `360px` upward, all tap targets `>= 44px × 44px`.
2. **Eliminate 3D clutter completely:** Remove Three.js / React Three Fiber (`three`, `@react-three/fiber`) and `apps/web/src/three/*` + `ThienThoiThresholdOverlay` from the active app and bundle, slashing initial JS weight and eliminating WebGL mobile issues.
3. **Diagnostic → Verification → Expert Handbook → Q&A Reading Flow (all 100% free):**
   - **Tâm Điểm Lá Số** (30-second plain-Vietnamese headline archetype + #1 risk alert / `Tử Huyệt` detector).
   - **Bắt Mạch Đời Người** (6 plain-language aspects of Mệnh & Thân, **3-Year Past Verification**, **12-Palace /100 Energy Scores**, and **Full 12-Month Fortune Wave Chart with concrete `Nên / Tránh` cards for all 12 months**).
   - **Luận Giải Chuyên Gia Trọn Đời (6 Chương)** using an explicit **2-Layer Architecture ("Bố Cục 2 Tầng")**:
     - *Tầng 1 — Luận Giải Đời Thực & Hành Động* (always visible, natural conversational Vietnamese, direct conclusions, concrete do/don't guidance).
     - *Tầng 2 — Căn Cứ Tinh Đẩu & Nguồn Cổ Thư* (cleanly organized expandable/toggleable proof block showing exact stars, brightness, Tam Hợp/Xung Chiếu, Tuần/Triệt, Tứ Hóa, Phi Tinh, classical patterns, and book citations).
   - **Hỏi Chuyên Gia (Interactive Q&A — 100% free):** 7 topic chips with Han seals (`官 Công danh`, `財 Tiền bạc`, `夫 Tình duyên`, `田 Nhà đất`, `疾 Sức khỏe`, `子 Con cái`, `年 Năm {targetYear}`), age-aware personalized question prompts referencing the user's real stars/palaces, plus a free-text question input routed deterministically to specialized sub-solvers (e.g., marriage timing, career pivot, property timing, annual risk) returning a direct structured answer (Verdict → Star Evidence → Multi-Year Timing Scan → Warnings & Advice → Sources + Disclaimer).
4. **Preserve all existing astronomical & multi-system superpowers:** Keep True Solar Time, Vietnam/China calendar diff, 63/34 province bi-temporal location picker, Nam Phái vs Toàn Thư dual-school comparison, Bát Tự, Chu Dịch Lục Hào, Hợp Bàn 2 lá số, Định Bàn Bayes 48 câu, Saved Profiles, Shareable URL, Retina Poster export, and Print/Text Dossier export.

### Non-Goals
- No user accounts, login walls, coin/credit systems, paywalls, or database persistence (remain 100% stateless & privacy-first).
- No external LLM API calls or paid AI dependencies (0đ recurring server cost).
- No modification to the deterministic astronomical/an-sao core math in `packages/geo-time` or `packages/kernel` star placement formulas (only read/call existing `castZiweiChart` for multi-year scans).

### Anti-Goals (Failure Conditions)
- **Failure if it still reads like a database dump:** Rendering raw KB rule bullets (`claimVi`) without synthesizing a coherent, natural-Vietnamese verdict and actionable takeaway is a failure.
- **Failure if any star/age/year is invented:** Every star name, brightness, palace branch, Tuần/Triệt flag, Đại Hạn age bracket, and Lưu Niên transit year mentioned in prose MUST come directly from `ChartIR` / `castZiweiChart` output.
- **Failure if sources disappear:** Hiding or dropping classical book citations (`Tử Vi Đẩu Số Toàn Thư`, `Nam Phái Phú Cổ`, `Tứ Trụ Bát Tự`) violates the user's explicit praise of our site.
- **Failure if mobile requires pinch-zooming a cramped 4×4 table to read basic info:** Mobile must present readable full-width palace cards first, with the traditional 4×4 grid available on demand.

---

## 3. Constraints

- **Deployment Platform:** Vercel (`vercel.json`) — static Vite SPA (`apps/web/dist`) + Node 22 serverless functions (`api/**/*.ts`).
- **CSP & Security Headers (`vercel.json`):** Strict `default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `style-src 'self' 'unsafe-inline'`, `font-src 'self' data:` — all fonts remain self-hosted via `@fontsource/*`, all charts/SVGs rendered locally without CDN scripts.
- **Serverless Latency & Payload Budget [Our Call]:** Measured baseline `/api/chart/bundle` is ~305.6 KB uncompressed / ~43.0 KB gzipped (~58ms warm compute) due to legacy fields (`activeSheet`, `namPhaiSheet`, `toanThuSheet`, `domainSections`, `allProvenanceChips`). Rather than breaking existing server/client contracts, we keep `/api/chart/bundle` **strictly additive** and enforce a tight delta budget on the new `expertReport` field: **`<= 60 KB` uncompressed / `<= 14 KB` gzipped** and **`<= 40ms` added compute** (total warm compute `< 120ms`, total gzipped response `< 60 KB` — fast even on mobile 4G).
- **Local E2E / Dev Server Parity [Our Call]:** Register `{ urlPath: '/api/expert/ask', entry: 'expert/ask.ts', compiled: 'expert/ask.mjs' }` in `apps/web/scripts/serve-e2e.mjs` alongside the Vercel serverless route `api/expert/ask.ts`.
- **Existing API Backward Compatibility & Zero-Hour-Leak Invariant [Our Call]:**
  - Preserve all existing fields on `/api/chart/bundle` additively so differential, corpus, and poster/dossier utilities keep working without regressions.
  - Strictly preserve the existing **zero-hour-leak invariant** (`tests/server/api-handlers.test.ts`): when a user chooses `TIME_WINDOW` or `UNKNOWN` birth hour, form submission routes directly to `Khảo Giờ Sinh` (Định Bàn Bayes) first; if they skip rectification (`rectStatus === 'INVARIANT_INTERSECTION'`), both `bundle.expertReport` (`mode: 'INVARIANT_ONLY'`) and `POST /api/expert/ask` suppress all hour-dependent 12-palace scores, Tử Huyệt, 12-month Nguyệt Hạn, and Ziwei palace prose, returning day/month/year Bát Tự invariant insights plus a clear CTA to run `Khảo Giờ Sinh` (2 minutes) to unlock full 12-palace expert reading. When `EXACT_TIME` (default) or a locked shichen hour is present, `mode: 'FULL'` renders all 5 tabs directly with `Bắt Mạch` active.

---

## 4. Approaches Considered

| Approach | Description | Pros | Tradeoffs | Decision |
|---|---|---|---|---|
| **Approach 1: Pure Deterministic Narrative Synthesis Engine** | Build a dedicated deterministic Vietnamese narrative synthesizer (`api/_lib/expertSynthesis.ts` + `api/_lib/expertQa.ts`) directly over `ChartIR`, multi-year `castZiweiChart` scans, `structuredPatterns`, `dinhTapReport`, `bazi`, and `kb/vanmenh_rules.json` (579 rules). | 0đ API cost forever; unlimited free usage; <150ms instant response; 100% zero hallucination; every sentence deterministically traceable to stars and classical texts. | Completely arbitrary edge-case free-text questions map to the closest domain + sub-intent solver rather than open-ended LLM conversation. | **Selected by user** |
| **Approach 2: Hybrid Deterministic + LLM Free-Text Q&A** | Deterministic base + call external LLM API (e.g. Gemini) only when user types a free-text question. | More flexible phrasing for niche custom user life situations. | Requires managing API keys on Vercel, rate limits / quota exhaustion risk under traffic, latency (5–15s), and prompt-guarding against hallucinated stars. | Rejected (user chose Approach 1) |

---

## 5. System Architecture & Data Contracts

### 5.1 Backend Synthesis Pipeline (`api/_lib/`)

Add two focused, pure TypeScript modules invoked by `api/_lib/bundle.ts` (and a new lightweight endpoint `api/expert/ask.ts`):

1. **`api/_lib/expertScoring.ts` — Quantitative Palace Scoring, Tử Huyệt Risk Detector, Past 3-Year Verification & 12-Month Fortune Wave**
   - **12-Palace Energy Score (`palaceScores: ExpertPalaceScore[]`):**
     - Deterministic score `0..100` per palace (clamped `25..98`) computed from transparent astrological weights:
       - Base `62`
       - Major star brightness (own or borrowed for Vô Chính Diệu): `Miếu +14`, `Vượng +10`, `Đắc +6`, `Bình 0`, `Hãm -10` (averaged/capped when 2 major stars; Vô Chính Diệu without Tam Không slight `-4`, with Tam Không `+3`)
       - Auspicious stars (`Lộc Tồn`, `Thiên Mã`, `Tả Phụ`, `Hữu Bật`, `Văn Xương`, `Văn Khúc`, `Thiên Khôi`, `Thiên Việt`, `Hồng Loan`, `Thiên Hỷ`, `Thiên Quan`, `Thiên Phúc`, `Đào Hoa`, `Long Trì`, `Phượng Các`, `Quốc Ấn`, `Đường Phù`): `+3` to `+6` each (capped)
       - Malefic / Sha stars (`Kình Dương`, `Đà La`, `Hỏa Tinh`, `Linh Tinh`, `Địa Không`, `Địa Kiếp`, `Thiên Hình`, `Đại Hao`, `Tiểu Hao`, `Cô Thần`, `Quả Tú`, `Phục Binh`, `Kiếp Sát`, `Thiên Riêu`): `-4` to `-8` each (with brightness mitigation for Miếu/Đắc Hỏa/Linh/Kình/Đà)
       - Natal & Active-Year Tứ Hóa: `Hóa Lộc +9`, `Hóa Quyền +6`, `Hóa Khoa +7`, `Hóa Kỵ -11`
       - Tam Hợp & Xung Chiếu contribution (35% weight of opposing palace + 20% each of the two Tam Hợp palaces, explicitly tracking which external stars attack or support the palace!)
       - `Tuần Trung` / `Triệt Lộ`: softens Hãm/Sát (`+5` rescue) or tempers Miếu/Lộc (`-6` delay; notes Triệt softens after age 30)
     - Tier labels: `>= 82`: `Đại Cát`, `70–81`: `Thuận Lợi`, `56–69`: `Trung Hòa`, `45–55`: `Cần Lưu Tâm`, `< 45`: `Báo Động`.
     - **Tử Huyệt (Top Risk Alert):** Identifies the lowest-scoring palace (and/or any active `PHA_CACH` / `CANH_BAO` / `dinhTapReport.activeHits` with `polarity === 'HUNG'`), outputs `riskPercent = 100 - score`, concrete cause in plain Vietnamese, and defensive action.
   - **Past 3-Year Verification (`pastYears: ExpertPastYearCheck[]`):**
     - For `y ∈ [targetYear - 3, targetYear - 2, targetYear - 1]` (skipping years before birth year `profile.year`):
       - Calls `castZiweiChart` for year `y` on the active silo (`nam-phai` or `toan-thu`) — fast (~0.5ms each).
       - Extracts `nominalAge = y - birthYear + 1`, Lưu Niên palace, Tiểu Hạn palace, active Đại Hạn palace, Lưu Tứ Hóa (`Hóa Lộc`, `Hóa Quyền`, `Hóa Khoa`, `Hóa Kỵ`), and `Lưu Thái Tuế` / `Lưu Kình Dương` / `Lưu Đà La` / `Lưu Lộc Tồn` / `Lưu Thiên Mã` / `Lưu Tang Môn` / `Lưu Bạch Hổ`.
       - Synthesizes a plain-Vietnamese 2–3 sentence verification summary (headline theme + likely concrete life pressure/opportunity + checkable prompt like *"Bạn thử nhớ lại năm {y}: công việc/gia đình có giai đoạn phải xoay xở hoặc thay đổi nhịp độ không?"*) + traceable transit star tags.
   - **Full 12-Month Fortune Wave (`monthlyWave: ExpertMonthlyWaveEntry[]`):**
     - For Lunar Months `1..12` of `targetYear`:
       - Reads `activeSheet.nguyetHan[m-1]` and `activeSheet.luuNguyetSihua[m-1]`.
       - Scores each month (`30..96`) combining the Nguyệt Hạn palace base score, Lưu Nguyệt Tứ Hóa (`Lộc/Quyền/Khoa/Kỵ`), collision with `Lưu Thái Tuế` / `Tiểu Hạn` / natal `Hóa Kỵ` / Sát tinh.
       - Tags peak month(s) (`Đỉnh Lộc`) and trough month(s) (`Đáy Hạn`).
       - Generates specific, concrete **`nenLamVi` (2 actionable Do bullets)** and **`canTranhVi` (2 actionable Don't bullets)** tailored to the exact palace + Lưu Nguyệt Tứ Hóa + natal stars in that palace — **100% unlocked for all 12 months**.

2. **`api/_lib/expertSynthesis.ts` — Tâm Điểm, 6-Aspect Bắt Mạch & 6-Chapter 2-Layer Expert Handbook**
   - **Star Personality & Domain Plain-Vietnamese Lexicon (`STAR_PLAIN_PROFILE`):**
     - Covers all 14 Chính Tinh (Miếu/Vượng/Đắc vs Bình/Hãm nuances) + key Phụ/Sát tinh (`Lộc Tồn`, `Thiên Mã`, `Văn Xương`, `Văn Khúc`, `Tả Phụ`, `Hữu Bật`, `Thiên Khôi`, `Thiên Việt`, `Hồng Loan`, `Thiên Hỷ`, `Đào Hoa`, `Thiên Riêu`, `Cô Thần`, `Quả Tú`, `Kình Dương`, `Đà La`, `Hỏa Tinh`, `Linh Tinh`, `Địa Không`, `Địa Kiếp`, `Thiên Hình`, `Thiên Không`, `Tuần`, `Triệt`, `Tứ Hóa`).
     - Written in **modern, clear, grounded Vietnamese** — addressing the reader directly by gender/age tone (`bạn`, or `anh`/`chị` when appropriate; default neutral respectful `bạn` for consistency across all ages) and translating astrological mechanics into concrete human traits, workplace styles, money habits, relationship dynamics, and health tendencies.
   - **Tâm Điểm Lá Số (`headline: ExpertHeadline`):**
     - `archetypeTitleVi`: Plain-Vietnamese archetype derived from top `structuredPatterns` or Mệnh major-star combination (e.g., *"Mẫu người Thiên Phủ – Tả Hữu: vững vàng, giữ chữ tín và giỏi quản trị nguồn lực"*).
     - `oneMinuteVerdictVi`: 2–3 crisp sentences giving the bottom-line life arc (Mệnh + Cục relationship + Thân shift after age 30 + current Đại Hạn position).
     - `cucMenhPlainVi`: Plain-language translation of `menhCucRelationVi` (e.g. *Cục sinh Mệnh → môi trường và thời thế hay nâng đỡ*, *Mệnh khắc Cục → tự lực vươn lên, phải chủ động tạo sân chơi*).
     - `tuHuyetAlert`: `{ palaceName, branchVi, branchIndex, score, riskPercent, headlineVi, plainReasonVi, remedyVi }`.
   - **Bắt Mạch Bản Mệnh & Cung Thân (`sixAspects: ExpertAspectCard[6]`):**
     1. `Tính cách bên ngoài` (Cung Mệnh chính tinh + độ sáng + Tứ Hóa)
     2. `Nội tâm & cách nghĩ` (Mệnh phụ tinh + Phúc Đức + Tứ Linh / Cô Quả / Xương Khúc)
     3. `Hậu vận sau tuổi 30` (Cung Thân đóng đâu, ý nghĩa cụ thể khi bước vào trung vận, hiệu ứng Tuần/Triệt giảm dần sau 30t)
     4. `Điểm mạnh nổi bật` (top auspicious formations / brightest palace / Hóa Lộc–Quyền–Khoa)
     5. `Điểm mù dễ vấp` (Hóa Kỵ + Sát tinh chiếu Mệnh/Thân/Phúc + warning patterns)
     6. `Thói quen tiền bạc` (Tài Bạch + Lộc Tồn / Song Hao / Không Kiếp / Tuần Triệt)
     - Every card includes `plainProseVi`, `keyTakeawayVi`, and `evidence` (`starsUsed[]`, `palacesUsed[]`, `citations[]` pulled from matched `solverReport` / `kbRuleMap` / `structuredPatterns`).
   - **Cẩm Nang Chuyên Gia 6 Chương (`chapters: ExpertChapter[6]`):**
     - Every chapter strictly follows the **2-Layer Architecture (`layer1Practical`, `layer2Evidence`)**:
       - `layer1Practical`:
         - `bottomLineVi`: 1–2 sentence direct verdict (bold lead-in).
         - `paragraphsVi`: 3–4 cohesive, plain-Vietnamese narrative paragraphs weaving actual stars, brightness, Tam Hợp/Xung Chiếu, Tuần/Triệt, and current age/Đại Hạn into human-understandable guidance (NO raw `01. ... 02. ...` disjointed rule dumps!).
         - `highlights`: Key bullet takeaways (e.g. *Nhóm nghề hợp*, *Mốc tuổi thuận*, *Cơ quan cần giữ*).
         - `doListVi` (`Nên làm`) & `dontListVi` (`Cần tránh`).
       - `layer2Evidence`:
         - `focusPalaces`: Exact palaces examined (chính cung, đối cung, tam hợp, giáp cung) with their stars, brightness, Tứ Hóa, Tuần/Triệt.
         - `matchedPatterns`: Classical `structuredPatterns` relevant to this chapter (with Hanzi + source + broken/intact state).
         - `classicalCitations: ExpertCitation[]` **[Our Call]**: Unified polymorphic provenance array (`kind: 'kb_rule' | 'dinh_tap' | 'pattern' | 'classical_axiom'`) with `sourceVi`, `quoteVi`, optional `hanziOriginal`, and optional `rarityPct`. Domains covered by `kb/vanmenh_rules.json` (`menh`, `quan`, `tai`, `phu_the`, `dien`, `phuc`, `thien_di`, `tat_ach`) pull live matched AST rules with empirical `rarityPct`; domains with 0–1 KB rules (Chapter 6 `van-han`, Q&A `con-cai` / `Tử Tức`, Q&A `nam-hien-tai` / `Lưu Niên`) pull from `dinhTapReport` (`classicalNote`), `structuredPatterns` (`classicalSource`), and curated static classical references (*Tử Vi Đẩu Số Toàn Thư*, *Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang*, *Cùng Thông Bảo Giám*) without fabricating `rarityPct` or modifying `@vanmenh/kb`.
     - The 6 Chapters:
       1. **`ban-menh` — Chương 1: Cốt Cách, Bản Mệnh & Hậu Vận (Mệnh · Thân · Phúc Đức)**
       2. **`su-nghiep` — Chương 2: Công Danh, Nghề Nghiệp & Bước Ngoặt (Quan Lộc · Mệnh · Thiên Di)** — includes explicit assessment of *làm chuyên môn vs quản lý vs tự kinh doanh*.
       3. **`tai-san` — Chương 3: Tài Lộc, Cách Giữ Tiền & Nhà Đất (Tài Bạch · Điền Trạch · Phúc Đức)** — cashflow style, leakage risks (`Song Hao`, `Không Kiếp`, `Hóa Kỵ`), property accumulation timing.
       4. **`tinh-duyen` — Chương 4: Tình Duyên, Hôn Nhân & Con Cái (Phu Thê · Tử Tức · Mệnh)** — partner archetype, early vs late marriage fit (`Triệt`/`Tuần`/`Cô Quả`/`Hồng Loan`), marriage-favorable Đại Hạn & standout years, relationship maintenance advice.
       5. **`suc-khoe` — Chương 5: Sức Khỏe & Cân Bằng Ngũ Hành (Tật Ách · Bát Tự Điều Hầu · Dụng Thần)** — integrates Tử Vi Tật Ách stars with Bát Tự `dieuHau` & `phuUcDungThan` (practical organs to protect, sleep/stress/diet rhythm).
       6. **`van-han` — Chương 6: Bản Đồ 8 Đại Vận & Chiến Lược 10 Năm Tới** — structured timeline of every 10-year Đại Hạn (with calendar years `birthYear + startAge - 1` .. `birthYear + endAge - 1`, score `/100`, verdict `Vận bứt phá` / `Vận tích lũy` / `Vận thử thách`, highlight of **current active Đại Hạn**, plus upcoming 3-year strategic forecast!).

3. **`api/_lib/expertQa.ts` & `api/expert/ask.ts` — Deterministic "Hỏi Chuyên Gia" Engine**
   - Supports **7 structured topics** (matching the screenshots' Han seals & clean Vietnamese labels):
     1. `cong-danh` (`官`, `Công danh`) — inspects `Quan Lộc`, `Mệnh`, `Thiên Di`, `Nô Bộc`, current & next Đại Hạn, career `Lộc/Quyền/Khoa/Kỵ`.
     2. `tien-bac` (`財`, `Tiền bạc`) — inspects `Tài Bạch`, `Điền Trạch`, `Phúc Đức`, `Lộc Tồn`, `Hóa Lộc`, `Song Hao`, `Không Kiếp`, cashflow & risk years.
     3. `tinh-duyen` (`夫`, `Tình duyên`) — inspects `Phu Thê`, `Mệnh`, `Quan Lộc` (xung chiếu), `Phúc Đức`, `Tật Ách` (Thái Dương/Thái Âm spouse-star check!), `Hồng Loan`/`Thiên Hỷ`/`Đào Hoa`/`Thiên Riêu`/`Cô Thần`/`Quả Tú`/`Tuần`/`Triệt`, **plus a deterministic 12-year forward scan [Our Call]** (`targetYear..targetYear+11`) strictly using `castZiweiChart` outputs (preserving frozen `packages/kernel` & TS↔Python `chartSha256` 1:1 parity): flags standout years where `Lưu Thái Tuế` or `Tiểu Hạn` activates natal `Phu Thê` (or its đối cung `Quan Lộc` / tam hợp `Phúc Đức`, `Thiên Di`), activates the palace holding natal `Hồng Loan` / `Thiên Hỷ` / `Đào Hoa`, or where `Lưu Niên Hóa Lộc` / `Hóa Khoa` / `Lưu Lộc Tồn` / `Lưu Thiên Mã` lands in natal `Phu Thê` inside a favorable Đại Hạn — guaranteeing every cited star appears 1:1 on the rendered 12-palace board!
     4. `nha-dat` (`田`, `Nhà đất`) — inspects `Điền Trạch`, `Tài Bạch`, `Tử Tức` (xung chiếu), `Phúc Đức`, property-favorable Đại Hạn & upcoming years.
     5. `suc-khoe` (`疾`, `Sức khỏe`) — inspects `Tật Ách`, `Mệnh`, `Phụ Mẫu`, Bát Tự `dieuHau` & elemental imbalance, caution years.
     6. `con-cai` (`子`, `Con cái`) — inspects `Tử Tức`, `Điền Trạch`, `Phu Thê`, nurturing style & favorable years.
     7. `nam-hien-tai` (`年`, `Năm {targetYear}`) — inspects `targetYear` Lưu Niên, Tiểu Hạn, Lưu Tứ Hóa, active Đại Hạn, Đỉnh Lộc / Đáy Hạn months, and concrete quarterly roadmap.
   - **Personalized Age-Aware Suggested Questions (`suggestedQuestions`):**
     - Included in `bundle.expertReport.qaPresets` so the UI immediately renders chart-specific suggestions (e.g., *"Ở tuổi {nominalAge}, cung Phu Thê ({branchVi}) có {stars}: khoảng tuổi nào thuận nhất để lập gia đình?"*, *"Cung Quan Lộc ({branchVi}) đóng {stars}: nên đi chuyên sâu, lên quản lý hay tự làm riêng?"*) plus a dynamic per-topic hint strip just like `tuvivansu.com`: *"Gợi ý về công danh: hệ thống xét cung Quan Lộc (Hợi): Vũ Khúc (Hãm), ..."*.
   - **Free-Text Question Intent Router (`POST /api/expert/ask`):**
     - Accepts `{ birthInput, rectAnswers, rectStatus, topicId?, questionText }` (validated via `api/_lib/validation.ts`, rate-limited via existing `api/_lib/rateLimit.ts`).
     - Deterministic Vietnamese keyword/intent classifier extracts:
       - `topicId` (auto-detected if user typed without switching chip, e.g., *"khi nào cưới / nên duyên vợ chồng"* → `tinh-duyen` + sub-intent `TIMING_MARRIAGE`; *"có nên nhảy việc / mở công ty"* → `cong-danh` + sub-intent `CAREER_SWITCH_OR_BIZ`; *"mua nhà / đầu tư đất"* → `nha-dat` + sub-intent `PROPERTY_TIMING`; *"năm 2027 / sang năm"* → extracts explicit year `YYYY` and runs `castZiweiChart` for that exact year!).
     - Returns `ExpertQaAnswer`:
       - `code`: Short readable reference ID (e.g. `VM-2026-PT8A`, deterministic hash slice for print/reference)
       - `topicId`, `topicLabelVi`, `hanSeal`, `questionEchoVi`
       - `stepsTraceVi`: Real list of palaces/stars inspected (used for the crisp 0.5s live reading progress UI: e.g., `["Đọc câu hỏi và đối chiếu tuổi hiện tại", "Xét cung Phu Thê (Tỵ): Thiên Tướng đắc địa...", "Quét đại hạn hiện tại & 10 năm tới tìm mốc thuận lợi", "Tổng hợp cảnh báo và nguồn cổ thư"]`)
       - `verdictVi`: Paragraph 1 — direct bottom-line answer
       - `starAnalysisVi`: Paragraph 2 — cohesive star/palace/tam-hợp/tuần-triệt narrative
       - `timingAnalysisVi`: Paragraph 3 — Đại Hạn + exact standout calendar years & nominal ages
       - `cautionAndAdviceVi`: Paragraph 4 — risks, giáp cung / sát tinh warnings & actionable advice
       - `evidence`: Exact palaces, stars, matched classical rules & sources
       - `disclaimerVi`: Clear grounded note (for reference only; not medical/legal/financial advice; includes topic-specific note for Finance/Health).

---

## 6. Frontend Redesign & Mobile UX Architecture

### 6.1 Removal of 3D Sanctuary & Navigation Simplification
- **Remove completely:**
  - `apps/web/src/three/*` (`SacredSanctuaryCanvas`, `NgocLuAstrolabe3D`, `KimSachPalaceOrbit3D`, `RealmRelics3D`, `SacredAtmosphere`, `proceduralMaterials`)
  - `apps/web/src/components/ThienThoiThresholdOverlay.tsx`
  - `three`, `@react-three/fiber`, `@types/three` from `apps/web/package.json` and `three-sanctuary-vendor` chunk from `apps/web/vite.config.ts`
  - `.vm-tuvi-spatial-split`, `.vm-3d-viewport-anchor`, `.vm-sanctuary-stage`, `.vm-stage-slot`, `.vm-dock-card` 3D layout scaffolding in `App.tsx` & `theme.css`
  - Remove ambient sanctuary audio button clutter from primary mobile header (keep interface crisp and calm).
- **Theme Default Flip (`apps/web/src/lib/theme.ts`):**
  - Change default theme from `'son-mai'` (dark) to `'hoang-giay'` (light warm parchment paper: `#FAF6EE` page, `#FFFDF9` card surface, `#1C1917` primary ink, `#4A433B` secondary ink, `#991B1B` vermilion accent, `#9A6F22` antique gold, `#166534` auspicious jade).
  - Bump storage key to `'vanmenh.theme.v2'` so returning users who previously got stuck on default `'son-mai'` automatically experience the new readable light paper default (while still remembering any explicit toggle to dark mode `'son-mai'` afterward!).

### 6.2 Clean Page Flow (Mobile `390px` & Desktop `1280px`)

```
┌─────────────────────────────────────────┐
│ Header (48px sticky):                   │
│ [VẬN MỆNH · 命]       [Sáng/Tối] [Lưu] │
└─────────────────────────────────────────┘
         │
         ▼ (Before casting OR when clicking "Sửa")
┌─────────────────────────────────────────┐
│ Clean Centered Input Card               │
│ • Họ tên · Giới tính (Nam/Nữ pills)    │
│ • Dương lịch / Âm lịch (pill toggle)    │
│ • Ngày / Tháng / Năm                    │
│ • Giờ sinh (Can-Chi dropdown ↔ HH:MM)   │
│ • Nơi sinh (5 city quick-picks + search)│
│ • Năm xem hạn (mặc định năm hiện tại)   │
│ • [▾ Tùy chọn nâng cao] (lịch VN/TQ...) │
│ • [  Lập Lá Số & Xem Luận Giải  ]       │
└─────────────────────────────────────────┘
         │
         ▼ (After casting: form collapses into 1-line bar)
┌─────────────────────────────────────────┐
│ 👤 Nguyễn Văn A · Nam · 31/08/2006 01:45│
│    Thái Bình · Năm 2026    [Sửa] [Mới]  │
├─────────────────────────────────────────┤
│ Sticky Horizontal 5-Tab Bar:            │
│ [Bắt Mạch] [Lá Số] [Chuyên Gia 6C]      │
│ [Hỏi Chuyên Gia] [Mở Rộng]              │
└─────────────────────────────────────────┘
```

### 6.3 Tab-by-Tab Mobile & Desktop Layout

1. **Tab 1 — `Bắt Mạch` (`ExpertOverviewTab.tsx` — Default tab after casting):**
   - **True Solar Time & Calendar Chip Bar** (1 compact expandable row: clock vs True Solar Time + lunar date + Nam Phái / Toàn Thư switcher).
   - **Tâm Điểm Lá Số Card** (warm parchment card with crimson left accent bar): Archetype headline, 30-second plain verdict, Mệnh–Cục plain translation, and highlighted **Cảnh Báo Tử Huyệt** box (palace name, risk %, plain reason, 1-line defense + jump button `Soi cung này →`).
   - **Bản Mệnh & Cung Thân — 6 Khía Cạnh** (1-col stacked cards on mobile, 2-col on desktop): Each card shows icon + plain-Vietnamese insight + collapsible `Xem căn cứ sao & nguồn cổ thư`.
   - **Kiểm Chứng 3 Năm Quá Khứ** (`targetYear - 3 .. -1`): 3 crisp cards with year, nominal age, key transit tags, plain-language checkable summary, and subtle link *"Nếu 3 năm này chưa khớp? Thử Khảo Giờ Sinh →"*.
   - **Chỉ Số Vận Khí 12 Cung (`/100`)**: Horizontal progress bars color-coded by tier (`Đại Cát` jade → `Báo Động` crimson). Mobile shows Top 4 core + lowest-risk palace first with `Xem tiếp các cung còn lại ▾`; tapping any bar opens that palace detail.
   - **Sóng Vận Hạn 12 Tháng (`targetYear`) — 100% Miễn Phí**: Responsive SVG wave/area chart (marking green `Đỉnh Lộc` and red `Đáy Hạn`), month selector pills `T1..T12`, and active month card (plus "Xem danh sách đủ 12 tháng" toggle) displaying concrete **`🟢 Nên làm`** and **`🔴 Cần tránh`** bullets + Nguyệt Hạn / Lưu Nguyệt Tứ Hóa.

2. **Tab 2 — `Lá Số 12 Cung` (`ChartBoardTab.tsx` wrapping upgraded `PalaceEditorialSheet` & `MobilePalaceDeck`):**
   - **Mobile (`< 900px`):**
     - Compact **Thiên Bàn** card (Họ tên, Âm/Dương lịch, Bát Tự 4 trụ, Mệnh–Cục giải nghĩa, Âm Dương thuận/nghịch lý).
     - Mode toggle pill: **`Thẻ đọc từng cung (Dễ đọc)`** (default on mobile) | **`Bảng 4×4 truyền thống`**.
     - In Card view: Renders the **4 core palaces first** (`Mệnh`, `Quan Lộc`, `Tài Bạch`, `Phu Thê`) as full-width crisp cards (header with palace name, branch, Đại Hạn age, Tuần/Triệt badges; 2 clean columns: `Chính & Cát Tinh` vs `Sát & Lưu Niên`; tap to open full palace sheet), followed by **`▾ Xem thêm 8 cung còn lại`**.
   - **Desktop (`>= 900px`):** Full interactive 4×4 `PalaceEditorialSheet` with live **Tam Hợp** (gold) & **Xung Chiếu** (vermilion) highlights + **Bảng Soi Chi Tiết Cung Vị** (4 columns: Chính Tinh, Cát Tinh, Hung Sát Tinh incl. chiếu/giáp tags, Lưu Niên + plain summary & source chips) directly below the grid.
   - Action bar: `Nam Phái VN` / `Toàn Thư` toggle, `So sánh 2 phái` (when forked), `Lưu ảnh Lá Số (Retina)`, `In lá số`.

3. **Tab 3 — `Chuyên Gia (6 Chương)` (`ExpertHandbookTab.tsx`):**
   - Header banner: *"Cẩm Nang Luận Giải Chuyên Gia (6 Chương · 100% Miễn Phí)"* with quick-jump Table of Contents pills (`1. Bản Mệnh` .. `6. Đại Vận`) and `In toàn bộ bài luận` / `Chép bản chữ` buttons.
   - Renders each chapter as a clean, book-like single-column reading sheet (`max-width: 720px`, centered, generous spacing):
     - **Tầng 1 — Luận Giải Đời Thực & Hành Động** (always open): Bold conclusion box, readable paragraphs (`16.5px`, `line-height: 1.8`), structured highlight bullets, and a warm 2-part **`Nên làm` / `Cần tránh`** action box.
     - **Tầng 2 — Căn Cứ Tinh Đẩu & Nguồn Cổ Thư** (clean bordered accordion with clear label *"Xem căn cứ sao & trích dẫn cổ thư (N nguồn)"*, plus global switch *"Hiện sẵn nguồn cổ thư ở mọi chương"* so enthusiasts who want sources expanded everywhere can toggle once!).
   - Chapter 6 renders a visual **8 Đại Vận Timeline** (each 10-year block showing age range, calendar years, palace, score badge, active current-decade highlight, and plain-language strategy).
   - Preserves `StructuredPatternsPanel` (Cách cục & Định Tập) cleanly inside Chapter 1 & Chapter 6 evidence layers + access to `ScholarlyXRayDrawer` for advanced users.

4. **Tab 4 — `Hỏi Chuyên Gia` (`ExpertQaTab.tsx`):**
   - Visually inspired by the clean mobile reading UX of the user's `tuvivansu.com` screenshots:
     - Warm parchment card with framed border, **7 Topic Chips** with circular Han seals (`官 Công danh`, `財 Tiền bạc`, `夫 Tình duyên`, `田 Nhà đất`, `疾 Sức khỏe`, `子 Con cái`, `年 Năm {targetYear}`).
     - **Chart-aware hint card** directly below the chips: e.g., *"Gợi ý về tình duyên: hệ thống xét cung Phu Thê (Tỵ): Thiên Tướng đắc địa, đồng cung..."* + 2–3 one-tap **personalized question chips** generated from the user's age and stars.
     - **Question input box** (placeholder: *"Nhập câu hỏi bạn đang băn khoăn, ví dụ: Năm bao nhiêu tuổi phù hợp lập gia đình?"*) + primary vermilion CTA **`Xem chuyên gia luận (Miễn phí)`**.
     - **Live Step-by-Step Progress Card** (brief ~500ms animated progression using the real `stepsTraceVi`, skipped under `prefers-reduced-motion`): circular Han seal ring + checkmarks showing which palaces/stars are being examined.
     - **Structured Answer Card (`CHUYÊN GIA TRẢ LỜI · ĐÃ LUẬN XONG`)**:
       - Question quote strip with left crimson bar
       - 4 crisp, airy narrative paragraphs (`16.5px`, `line-height: 1.82`): Bottom-line verdict → Star & palace reasoning → Đại Hạn & specific standout years → Warnings & practical advice
       - Expandable **Căn Cứ Sao & Nguồn Cổ Thư** block
       - Soft tinted **Lưu ý tham khảo** callout box (financial/health/general disclaimer)
       - Footer row: `Mã bài VM-... · In bài · Hỏi câu khác`
   - Keeps history of asked questions in current session so user can compare answers across topics effortlessly.

5. **Tab 5 — `Mở Rộng` (`ExtendedToolsTab.tsx`):**
   - Clean sub-pills housing all existing power features without overwhelming beginners:
     - **`Tứ Trụ & Lục Hào`** (`BaziLiuyaoPanel` — Bát Tự 4 trụ, Dụng Thần, Điều Hầu, Gieo quẻ Lục Hào thời gian thực)
     - **`Hợp Bàn 2 Lá Số`** (existing `HopBanModal` promoted inline or modal trigger — 100% free)
     - **`Khảo Giờ Sinh (Định Bàn)`** (existing `Step2Rectification` 48-question Bayesian hour finder)
     - **`Hồ Sơ & Xuất Ấn Bản`** (`SavedProfilesModal`, `RetinaPosterModal`, Share URL, Donate section — clearly voluntary)

6. **Print & Floating UX Polish:**
   - Dedicated `@media print` CSS rule so clicking `In bài` on either the 6-Chapter Handbook or a Q&A answer prints clean black-on-white typography without navbars or buttons.
   - Subtle floating Scroll-to-Top button (`↑`, `44×44px`) appearing after scrolling down on mobile.

---

## 7. What's Left to the Builder

- Exact numeric calibration weights for the `/100` palace & monthly wave scoring curves (as long as scores stay monotonic with brightness/Cát-Sát/Tứ Hóa balance, clamped to sensible ranges, and deterministic across runs).
- Exact copy variations inside `STAR_PLAIN_PROFILE` and sub-intent Vietnamese keyword lists in `expertQa.ts` (as long as every sentence is plain natural Vietnamese, non-fatalistic, respectful, and backed by real `ChartIR` facts).
- Exact component file decomposition inside `apps/web/src/components/expert/` and CSS token naming inside `apps/web/src/styles/theme.css`.
- Updating affected tests (`m2-regression.test.tsx`, `ui-and-poster.test.tsx`, `web.smoke.test.tsx`, `spatial-overhaul.test.tsx`, and E2E suites) to assert the new 3D-free mobile-first UI and adding unit + component tests for `expertScoring`, `expertSynthesis`, `expertQa`, and `/api/expert/ask`.

---

## 8. Verification Criteria (Done Definition)

1. `pnpm run typecheck` passes with 0 errors across workspace packages, `api`, and `apps/web`.
2. `pnpm run test` (all SDK tests, server/differential tests, new expert synthesis & Q&A unit tests, and web component tests) passes 100%.
3. `pnpm run build` succeeds cleanly with **zero `three` / WebGL chunks** in `apps/web/dist/assets/`.
4. Zero hallucination invariant tested: every star name, palace name, and Đại Hạn age range in `expertReport` and `/api/expert/ask` matches the input `ChartIR` on a multi-chart test matrix (including Vô Chính Diệu, Tuần/Triệt, male/female, multiple ages including young age ~21 and mid-life ~35+).
5. Visual & mobile readability verified live in a real browser at both **`390×844` (mobile)** and **`1280×800` (desktop)**: default light parchment theme, zero horizontal scroll (`scrollWidth <= innerWidth`), readable `>= 16px` prose, all 5 tabs functional, 12-month wave & 6-chapter 2-layer handbook & Hỏi Chuyên Gia Q&A verified end-to-end.
