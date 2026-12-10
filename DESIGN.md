# DESIGN.md — Vận Mệnh Spatial & Visual System (v2.1 — Single Source of Truth)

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
  2. **3 Điểm Cốt Lõi + 1 Việc Cần Tập Trung Nhất:** Tối đa 3 gạch đầu dòng ngắn + 1 thẻ hành động nổi bật cho giai đoạn hiện tại.
  3. **4 Thẻ Đời Sống (Grid 2×2 trên PC, 1 cột trên Mobile):** **Sự nghiệp · Tiền bạc · Tình cảm · Sức khỏe**. Mỗi thẻ chỉ hiện tiêu đề + 1 câu tóm tắt; **bấm vào mới mở Sheet/Drawer đọc sâu**.
  4. **Các công cụ mở rộng (Bát Tự, Lục Hào, Hợp Bàn, Trạch Nhật, Khảo Giờ Sinh, Hỏi Chuyên Gia):** Đưa vào thanh điều hướng gọn (tabs hoặc bottom bar trên Mobile) — không tranh giành diện tích với bài đọc chính.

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
- **12-Palace Astrolabe (Tầng 2):** `PalaceEditorialSheet.tsx` + `components/palace-editorial/{palaceGeometry,PalaceCell,PalaceSightlineOverlay,CenterThienBan,ChartCustomizeSheet,DualLayerPalaceSheet}` (mặc định `showAllStars = false` chỉ hiện Chính Tinh + Tứ Hóa + Tuần/Triệt, bật công tắc `Hiện đủ 105 sao` khi cần soi học thuật; bấm cung mở `DualLayerPalaceSheet` song tầng Ý nghĩa đời thường trên / Cơ sở học thuật & Cổ thư thu gọn dưới).
- **East Application Shell (Single-Row Top Bar):** `EastApp.tsx` + `east/{eastInitialState,useEastRectification,useEastBundleAndSync,EastStudioWorkspace,EastLandingShell,EastModalsLayer}` + `components/studio/StudioShell.tsx` (Top Bar 1 hàng `Logo · Hồ sơ · [ Dễ hiểu | Toàn bàn 12 cung ] · Công cụ ▾ · Tiện ích`, bỏ sidebar trái dày đặc; Mobile Bottom Bar 4 mục `Dễ hiểu · 12 Cung · Công cụ · Hồ sơ` chuẩn `>= 44×44px` & `safe-area-inset-bottom`, bề mặt solid tối ưu Helio P35).
- **Bát Tự & Lục Hào:** `BaziLiuyaoPanel.tsx` + `components/bazi-liuyao/{baziLiuyaoLabels,BaziStrengthSection,BaziFourPillarsSection,LiuyaoZhouyiClassicCard,LiuyaoScholarlyLinesTable,LiuyaoDivinationSection}`.
- **Tầng 1 (Studio v2 — Mặc định Đọc Dễ Hiểu):** `apps/web/src/components/plain-reading/{plainVietnameseTranslator,PlainReadingView,LifeCardSheet,index}.ts(x)` (lazy-loaded để giữ main JS chunk `< 280 KB`; Hero Kết Luận 1 câu, 3 Điểm Cốt Lõi + 1 Việc Cần Tập Trung Nhất, 4 Thẻ Đời Sống 2×2 PC / 1 cột Mobile mở Sheet đọc sâu, và nút thu gọn `"Xem cơ sở Tử Vi"`).

---

## 8. Cổng Kiểm thử 3 Lớp Trên Thiết bị Thật (Bắt buộc trước Production)
1. **Lớp 1 — Playwright + Axe a11y:** Kiểm tra `1440×900`, `1280×800`, `390×844`, `360×800`; `0` critical/serious Axe errors; `scrollWidth <= clientWidth`; main JS chunk `< 280 KB`; `assertBuiltBundleSecurity()` PASS.
2. **Lớp 2 — Thiết bị thật Samsung Galaxy A03s (`SM-A037F`, ADB `192.168.1.188:5555`):** Chạy `vite preview --host 0.0.0.0 --port 4173`, mở trên Chrome Android thật qua ADB, chụp ảnh thực tế (`adb exec-out screencap -p`) ở đủ 5 màn hình (Landing → Form → Đọc Dễ Hiểu → Thẻ Đời Sống → Toàn bàn 12 cung), kiểm tra tốc độ cuộn & vùng chạm thật trên máy yếu (Helio P35).
3. **Lớp 3 — Vercel Preview URL:** Deploy bản preview (`vercel` **không** `--prod`) để chủ dự án & người dùng thật duyệt trực tiếp trên iPhone/PC trước khi promote lên Production.
