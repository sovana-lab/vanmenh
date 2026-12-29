# DESIGN.md — Vận Mệnh Spatial & Visual System (v2.3 — Single Source of Truth)

> **Quy tắc tối thượng:** Đây là **nguồn chân lý duy nhất** cho mọi quyết định UI/UX của `vanmenh`. Khi chỉnh sửa hoặc đại tu giao diện, **KHÔNG** load chồng chéo các skill thiết kế khác (`ui-ux-pro-max`, `hallmark`, `design-system`, `frontend-design-direction`, `gemini-frontend-design`). Mọi component mới phải tuân thủ tuyệt đối tài liệu này.

---

## 1. Aesthetic North Star: "Tĩnh Thất Quan Tượng & Sắc Phong Đại Việt"
Lấy cảm hứng từ **Đình Bát Phong – Khâm Thiên Giám Huế**, **Am Bạch Vân (Trạng Trình Nguyễn Bỉnh Khiêm)** và **5 Quốc Bảo Đại Việt** (*Trống đồng Ngọc Lũ, Kim Sách triều Nguyễn, Ấn Sắc Mệnh Chi Bảo, Đồng xu Cảnh Hưng, Sắc phong Hoàng Giấy Nghĩa Đô*). Cảm giác chủ đạo: **tĩnh tại, thoáng đãng, sang trọng như một cuốn sách in mỹ thuật**, tuyệt đối không giống bảng điều khiển kỹ thuật (dashboard) nhồi nhét.

---

## 2. Kiến trúc Trải nghiệm 2 Tầng (Progressive Disclosure — Chống Ngợp Thông Tin)
Được thiết kế trực tiếp từ phản hồi người dùng thật (người mới bị ngợp khi thấy quá nhiều cột/sao/thuật ngữ cùng lúc trên PC & Mobile):

### Tầng 1 (MẶC ĐỊNH): Chế độ "Đọc Dễ Hiểu" (Plain-Vietnamese Focus Mode)
- **Bố cục tập trung 1 cột (`max-width: 760px` trên PC, full-bleed padding `16px–20px` trên Mobile):**
  - **Loại bỏ sidebar nhồi nhét bên trái** khỏi luồng đọc mặc định.
  - **Top Bar siêu gọn (1 hàng duy nhất):** Logo Vận Mệnh · Chọn/Đổi hồ sơ · Công tắc 2 trạng thái **`[ Dễ hiểu | Toàn bàn 12 cung ]`** · Nút Tùy chỉnh/Tiện ích gom gọn trong 1 menu/drawer.
- **Thứ tự đọc tuyến tính, mỗi màn hình chỉ 1 điểm tập trung:**
  1. **Hero Kết Luận (1 câu chốt bản chất):** Tóm tắt con người & thế vận hiện tại bằng tiếng Việt tự nhiên, không thuật ngữ Hán-Việt.
  2. **Điểm cốt lõi:** Tối đa 3 gạch đầu dòng ngắn. Không chèn ô hành động mẫu vào đầu bài; chỉ đưa gợi ý khi có tình huống cụ thể.
  3. **4 Thẻ Đời Sống (Grid 2×2 trên PC, 1 cột trên Mobile):** **Sự nghiệp · Tiền bạc · Tình cảm · Sức khỏe**. Mỗi thẻ chỉ hiện tiêu đề + 1 câu tóm tắt; **bấm vào mới mở Sheet/Drawer đọc sâu**.
  4. **Bát Tự:** Một lối đọc tiếp trong thân bài. Các công cụ cũ không xuất hiện thành dãy nút dưới bài; phần điều hướng xử lý riêng. Chưa biết giờ vẫn đọc theo ngày, khảo giờ tự chọn.

### Tầng 2 (1 CHẠM): Chế độ "Toàn bàn 12 cung / Học thuật" (Scholarly Mode)
- **Mặc định tối giản trên bàn 12 cung:** Chỉ hiển thị **Chính Tinh + Tứ Hóa + Tuần/Triệt** và tên cung rõ ràng để mắt không bị rối bởi 15–20 sao nhỏ li ti trong mỗi ô.
- **Công tắc `"Hiện đủ 105 sao"` (tắt mặc định):** Người nghiên cứu bật 1 chạm để xem toàn bộ phụ tinh, Lưu Niên, Phi Tinh.
- **Drawer luận giải song tầng khi bấm vào 1 cung:**
  - Phần trên: **Ý nghĩa đời thường** (dễ hiểu với người không biết Tử Vi).
  - Phần dưới (thu gọn/mở rộng): **Cơ sở học thuật & Trích dẫn cổ thư** (Chính tinh, Miếu/Vượng/Hãm, Cục–Mệnh, Phi Tinh).

---

## 3. Quy chuẩn Văn phong Đời thường (Plain-Vietnamese Copywriting Law)
- **Cấm thuật ngữ trần ở Tầng 1:** Tuyệt đối không ném thẳng các cụm như *"Phủ Tướng Triều Viên"*, *"Cục (Kim tứ cục) hỗ Bản Mệnh (Tuyền Trung Thủy)"*, *"Hóa Kỵ xung Thiên Di"* ra màn hình mặc định mà không có câu dịch nghĩa đời thường đi trước.
- **Công thức viết chuẩn:** `[Điều này có nghĩa gì với cuộc sống của bạn]` → `[Gợi ý hành động cụ thể]` → *(Ẩn trong nút "Xem cơ sở Tử Vi")* `[Thuật ngữ & trích dẫn cổ thư]`.
- **Độ dài đoạn văn:** Tối đa 2–3 câu mỗi đoạn, khoảng trắng rộng (`gap >= 24px` giữa các khối), không spam chữ đậm (`<strong>`) trong đoạn văn.

---

## 4. Danh sách Chống mẫu (Anti-Patterns — Cấm tái phạm)
- ❌ **Cấm** bố cục 3 cột dày đặc cùng lúc (Sidebar + 12 cung đầy 105 sao + Inspector panel) làm màn hình mặc định.
- ❌ **Cấm** chữ nhỏ dưới `13px` cho nội dung đọc (ngoại trừ nhãn tọa độ/mono phụ trợ tối thiểu `12px`).
- ❌ **Cấm** tràn ngang (`scrollWidth > clientWidth`) ở bất kỳ viewport nào từ `360px` đến `1920px`.
- ❌ **Cấm** vùng chạm nhỏ hơn `44×44px` trên Mobile, hoặc nút bấm bị thanh điều hướng / bàn phím ảo (IME) che khuất.
- ❌ **Cấm** để audio player, nút quản lý hồ sơ, nút AI Agents, nút chuyển phái dàn hàng ngang chiếm >20% chiều cao màn hình đầu tiên.

---

## 5. Typography & Effortless Readability
- **Ceremonial Display & Verdicts:** `'Newsreader'` paired with `'Be Vietnam Pro'` (`22px–32px`, tight tracking `-0.015em`, clean Vietnamese diacritics).
- **Body Copy (`.vm-sac-phong-prose`):** `'Be Vietnam Pro'`, **`17px–18px`**, **`line-height: 1.75–1.8`**, strict measure **`max-width: 62ch`**.
- **Tabular Figures / Coordinates:** `'JetBrains Mono'`, `font-variant-numeric: tabular-nums`, minimum `12px`.
- **Lazy Classical CJK / Hanzi Font (`@fontsource-variable/chiron-sung-hk`):** Giữ nguyên cơ chế lazy-load qua `apps/web/src/styles/chiron-cjk.css` + `ensureClassicalCjkFont()` (~905 kB WOFF2 không bao giờ được lọt vào critical CSS ban đầu).

---

## 6. Dual-Mode Semantic Color Tokens (WCAG AA >= 4.5:1)
- **Default Sanctuary Mode (Sơn Mài Đêm & Ánh Đèn Dầu):**
  - `--bg-abyss: #0B0907` · `--bg-canvas: #120E0B` · `--bg-surface: #1A1410` · `--bg-recessed: #241C16` · `--bg-elevated: #2B211A`
  - `--ink-deep: #F2E8D5` (`13.4:1`) · `--ink-secondary: #D0C3AC` (`8.7:1`) · `--ink-muted: #A99B84` (`5.4:1`)
  - `--border-fine: #382C22` · `--border-strong: #594634` · `--astral-gold: #D8B365` · `--vermilion-anchor: #C83219`
- **Opt-In Daylight Scroll Mode (`[data-scroll-theme="hoang-giay"]` — Sắc Phong Hoàng Giấy):**
  - `--scroll-bg: #EFE4CE` · `--scroll-ink: #18130F` (`13.6:1`) · `--scroll-secondary: #3E3328` (`8.9:1`).

---

## 7. Modular UI Architecture (Current Boundaries)
- **Unified Entry Portal & Anti-Duplication Rule (v2.2):** Trên Landing Page (`/`) chỉ duy nhất **một** khung cổng nhập liệu above-the-fold chứa 2 chế độ song song: **`Nhập ngày giờ sinh`** (`landing-start-chart-btn`) và **`Quét ảnh lá số`** (`landing-scan-chart-btn`), kèm liên kết tĩnh **`Xem thử lá số mẫu`** (`landing-demo-chart-btn`). **Cấm tuyệt đối** tái tạo nút đỏ trùng lặp dưới Bước 3 (`landing-story-start-btn`), thẻ lập lá số trùng lặp ở lưới công cụ (`landing-tool-chart`), hoặc form nhập liệu mở sẵn trùng dưới thanh resume (`hasCast === true`).
- **Interactive 3D Hồn Thiên Nghi & 12-Palace Preview (v2.3):** Trên Landing Page (`/`), `components/studio/Astrolabe3DStage.tsx` + `Astrolabe3DCanvas.tsx` (lazy-loaded `three-vendor` chunk, tự fallback về 2D `InteractiveAstrolabePreview` khi WebGL không khả dụng hoặc `prefers-reduced-motion: reduce`) cùng `<Tilt3DCard>` tạo chiều sâu không gian Khâm Thiên Giám mà vẫn giữ main JS chunk `< 280 KB`.
- **3-School Strict Isolation & Opt-In Comparison UX (v2.3):**
  - **Landing Showcase (`components/studio/ThreeSchoolsShowcase.tsx`):** 3 tab tách bạch **Nam Phái (Tân Biên) · Toàn Thư (Cổ Điển) · Bắc Phái (Phi Tinh)** trên cùng 1 cấu hình mẫu minh bạch (hiển thị phạm vi sao, dị bản Tứ Hóa Canh/Nhâm, câu Phú Hán–Việt xác thực cho Toàn Thư, và sơ đồ `A/B/C/D · →/←` cho Bắc Phái), không chứa nút `"Lập lá số"` trùng lặp.
  - **Studio School Switcher & Lens (`components/studio/SchoolSwitcherBar.tsx`):** Tích hợp trong cả Luận giải (`PlainReadingView`) và Toàn bàn 12 cung (`PalaceEditorialSheet`) với thanh chọn 1 chạm, khung **Lăng kính phái** thu gọn/mở rộng (Vòng Thái Tuế Nam Phái · Phú Cổ & Cách Cục Toàn Thư · Thuần 18 tinh diệu + A/B/C/D + Phi Hóa + Tự Hóa `→/←` Bắc Phái), phát tiếng lật giấy (`playPaperTurn`) và gợi ý `Tiên Sinh`.
  - **Opt-In Comparison (`components/studio/SchoolComparisonModal.tsx`):** Lazy-loaded; **chỉ** gọi `fetchChartBundle({ includeAltSilos: true })` khi người dùng chủ động bấm `"Đối chiếu 3 phái"`, tuyệt đối không trộn quy tắc chéo khi đang đọc 1 hệ phái.
- **Tiên Sinh Bắt Mạch Sắc Nét (`components/studio/SharpBriefCard.tsx`, v2.3):** Lazy-loaded pre-read card xuất hiện ngay sau khi người dùng lập lá số mới hoặc áp dụng ảnh quét (bỏ qua ở lá số mẫu / deep-link mặc định); hiển thị tức thì 0ms các tín hiệu tất định (`sharpSignals`) trong khi tinh chỉnh lời văn bất đồng bộ qua `POST /ai/sharp-brief`, kèm 4 nút nhảy nhanh (Sự nghiệp · Tiền bạc · Tình cảm · Vận năm) và nút 1 chạm `"Vào thẳng bài luận"`.
- **Ceremonial Intro (v2.2):** `components/studio/CeremonialIntro.tsx` (lazy-loaded) mở màn ~1.8s không chặn SEO/LCP trong lần đầu mỗi phiên (`sessionStorage` key `vanmenh.introSeen.v1`), tự động bỏ qua khi `prefers-reduced-motion: reduce`, thoát ngay bằng Click/Esc/`Bỏ qua`, và xem lại qua nút tĩnh **`Xem lại mở màn`** dưới chân trang Landing.
- **Hybrid 2-Tier Chart Scanner (v2.2):** `components/studio/ChartScanModal.tsx` (lazy-loaded) + `lib/chartScannerClient.ts` + Cloudflare Worker `POST /ai/scan-chart` (nén client `<= 1280px`, `< 650 KB`, xử lý thuần RAM Zero-PII, `SYNTH_RATE_LIMITER`, optional Turnstile). Tầng 1 trích ngày giờ sinh → Thẻ Xác Nhận 1 chạm → chuyển Âm→Dương qua `/api/calendar/convert` → an sao tất định bằng Rust `sovana`; Tầng 2 fallback khi ảnh che ngày sinh (hiển thị Mệnh/Thân/Chính tinh/Cục sơ bộ + điều hướng nhập ngày sinh hoặc khảo giờ).
- **Tiên Sinh Khâm Thiên Giám Companion (v2.2):** `components/companion/{tienSinhBus,tienSinhScripts,TienSinhCompanion}.ts(x)` dùng bộ huy hiệu `/brand/tien-sinh-{greeting,thinking,explaining,auspicious}.webp`. Ở Landing & Scanner chạy `mode="inline"`; ở Studio chạy **`mode="docked"`** tích hợp trực tiếp vào `FloatingAiChatWidget` làm **duy nhất một** nút nổi mở AI Chat (zero duplicate FAB, thu gọn thành ấn `命` lưu trong `localStorage`, chừa thoáng thanh bottom nav mobile `calc(76px + env(safe-area-inset-bottom))`).
- **Tactile Audio & Motion Layer (v2.2):** `lib/sacredAudio.ts` bổ sung `playPaperTurn`, `playSealStamp`, `playScanPulse`, `playPalaceChime(branchIndex)`, `playCompanionWhisper` (tuân thủ `sfxEnabled`/`sfxVolume`, zero autoplay trước thao tác người dùng). Mọi micro-interaction (`.vm-tactile-press`, `.vm-tactile-card`, `.vm-tactile-cell`) tắt hoàn toàn dưới `@media (prefers-reduced-motion: reduce)`.
- **12-Palace Astrolabe (Tầng 2):** `PalaceEditorialSheet.tsx` + `components/palace-editorial/{palaceGeometry,PalaceCell,PalaceSightlineOverlay,CenterThienBan,ChartCustomizeSheet,DualLayerPalaceSheet}` (mặc định `showAllStars = false` chỉ hiện Chính Tinh + Tứ Hóa + Tuần/Triệt, bật công tắc `Hiện đủ 105 sao` khi cần soi học thuật; bấm cung mở `DualLayerPalaceSheet` song tầng Ý nghĩa đời thường trên / Cơ sở học thuật & Cổ thư thu gọn dưới, đồng thời phát `playPalaceChime` + `emitTienSinhMood`).
- **East Application Shell (Single-Row Top Bar):** `EastApp.tsx` + `east/{eastInitialState,useEastRectification,useEastBundleAndSync,EastStudioWorkspace,EastLandingShell,EastModalsLayer}` + `components/studio/StudioShell.tsx` (Top Bar 1 hàng `Logo · Hồ sơ · [ Dễ hiểu | Toàn bàn 12 cung ] · Công cụ ▾ · Tiện ích`, mục `"Quét ảnh lá số"` đặt gọn trong menu Hồ sơ/Tiện ích Studio; bỏ sidebar trái dày đặc; Mobile Bottom Bar 4 mục `Dễ hiểu · 12 Cung · Công cụ · Hồ sơ` chuẩn `>= 44×44px` & `safe-area-inset-bottom`, bề mặt solid tối ưu Helio P35).
- **Bát Tự & Lục Hào:** `BaziLiuyaoPanel.tsx` + `components/bazi-liuyao/{baziLiuyaoLabels,BaziStrengthSection,BaziFourPillarsSection,LiuyaoZhouyiClassicCard,LiuyaoScholarlyLinesTable,LiuyaoDivinationSection}`.
- **Tầng 1 (Studio v2 — Mặc định Đọc Dễ Hiểu):** `apps/web/src/components/plain-reading/{PlainReadingView,ReadingAudioPlayer,ChapterAiEnhancementPanel}.tsx` (lazy-loaded để giữ main JS chunk `< 280 KB`; hỗ trợ đọc tập trung từng chương hoặc cuộn liền mạch, kèm phản hồi giấy lật `playPaperTurn` & gợi ý `Tiên Sinh`).

---

## 8. Cổng Kiểm thử 3 Lớp Trên Thiết bị Thật (Bắt buộc trước Production)
1. **Lớp 1 — Playwright + Axe a11y:** Kiểm tra `1440×900`, `1280×800`, `390×844`, `360×800`; `0` critical/serious Axe errors; `scrollWidth <= clientWidth`; main JS chunk `< 280 KB`; `assertBuiltBundleSecurity()` PASS.
2. **Lớp 2 — Thiết bị thật Samsung Galaxy A03s (`SM-A037F`, ADB `192.168.1.188:5555`):** Chạy `vite preview --host 0.0.0.0 --port 4173`, mở trên Chrome Android thật qua ADB, chụp ảnh thực tế (`adb exec-out screencap -p`) ở đủ các màn hình (Ceremonial Intro → Landing → Chart Scanner → Đọc Dễ Hiểu + Tiên Sinh Dock → Toàn bàn 12 cung), kiểm tra tốc độ cuộn & vùng chạm thật trên máy yếu (Helio P35).
3. **Lớp 3 — Vercel Preview URL:** Deploy bản preview (`vercel` **không** `--prod`) để chủ dự án & người dùng thật duyệt trực tiếp trên iPhone/PC trước khi promote lên Production.
