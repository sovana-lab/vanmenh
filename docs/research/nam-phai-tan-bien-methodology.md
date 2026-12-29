# Hồ Sơ Nghiên Cứu Chuẩn: Tử Vi Nam Phái (*Tử Vi Đẩu Số Tân Biên* — Vân Đằng Thái Thứ Lang)

> **Phạm vi & Nguồn sơ cấp:** Tổng hợp phục vụ thiết kế `api/_lib/schoolMethodology.ts` và system prompt `workers/vanmenh-ai/src/index.ts` (silo `nam-phai`). Đối chiếu trực tiếp từ bản văn nội bộ:
> - `knowledge/vn-namphai-reference/markdown/vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md` (ấn bản Sài Gòn 1956 — viết tắt **TB**).
> - `knowledge/vn-namphai-reference/markdown/vi_tu_vi_nghiem_ly_toan_thu_thien_luong.md` (cụ Thiên Lương — viết tắt **TL**).
> - `vanmenh/api/_lib/tanBien.ts` (chỉ mục `TB01–TB14`), `vanmenh/specs/axioms/{nam-phai,toan-thu}.json`, và `vanmenh/kb/vanmenh_rules.json` (1.863 quy tắc; `nam-phai`: 919).

---

## 0. Hiện trạng tri thức trong repo (KB & Axiom Snapshot)

| Thành phần | Số liệu thực tế | Ghi chú kỹ thuật cho Wave 2 |
|---|---|---|
| `vanmenh_rules.json` (tổng / `nam-phai`) | 1.863 / **919** (`stratum 1`: 700, `stratum 2`: 219) | Phân theo tiền tố: `VM-CT` (360), `VM-ST` (144), `VM-PA` (120), `VM-PB` (120), `VM-TH` (88), `VM-CC` (87). |
| Nguồn trong 919 rule `nam-phai` | Chỉ TB: **53** · TB + TT: **29** · Chỉ TT: **832** · Khác: **5** | Có 2 rule `disputed`: `VM-CC-091` (Can Canh) và `VM-CC-092` (Can Nhâm). |
| Trạng thái kiểm định `nam-phai` | `verified`: **498** · `editorial_synthesis`: **419** · `disputed`: **2** | Mật độ từ khóa hiện có: `Tuần` (44), `Triệt` (45), `Tứ Hóa` (88), `Hóa Kỵ` (39), `Giáp` (4), `Nhị hợp` (1), `Thái Tuế` (1), `Tràng Sinh` (0), `Bác Sỹ` (0). |
| Nhiễm chéo Bắc Phái trong `nam-phai` | `Bắc Phái` (0), `Phi Hóa` (0), `Tự Hóa` (0) | 40 rule Phi Tinh nằm tách bạch ở silo `bac-phai-phi-tinh` (`VM-BP-*`). |

---

## 1. Triết lý & Thứ tự luận giải chuẩn Tân Biên

**Triết lý lõi:** Nam Phái đọc lá số theo **tinh hệ tổng hợp (chính tinh + độ sáng + vòng sao phụ + thế đứng cung + Tuần/Triệt + Tứ Hóa năm sinh)**, lấy **"Biết mệnh để tu tâm, hiểu thời để giữ mình"** làm gốc. Không gán điểm `/100`, không kết án định mệnh.

### 1.1. Quy trình 12 bước luận giải (TB II, mục 1.1–1.12, tr. 30–32)

| Bước | Hạng mục (TB) | Quy tắc đọc & trọng số diễn giải |
|---|---|---|
| 1 | **Thuận/Nghịch lý (N–T–N–G)** (1.1) | Xét tính âm/dương giữa năm–tháng và ngày–giờ sinh. Thuận thì nhịp đời ít giằng xé nội tâm; nghịch thì hay tự điều chỉnh, rèn qua va chạm. |
| 2 | **Tương sinh/Khắc (N–T–N–G)** (1.2) | Ngũ hành năm sinh tháng, tháng sinh ngày, ngày sinh giờ: thuận dòng sinh thì nền tảng liền mạch, ít đứt gãy. |
| 3 | **Tương hợp/Tương phá** (1.3) | Xét Can Chi năm–tháng và ngày–giờ (hợp/phá) để ước lượng độ thông suốt bẩm sinh. |
| 4 | **Bản Mệnh – Cục** (1.4) | **Mệnh sinh Cục** (thuận, tốt nhất theo TB): xuất sức tạo thành tựu; **Cục sinh Mệnh**: được hoàn cảnh nâng đỡ nhưng TB xếp dưới Mệnh sinh Cục về độ bền tự chủ; **Mệnh khắc Cục**: phải ngược dòng, thành quả đến chậm/hao sức. *(Lưu ý: một số phái Nam Phái sau này đảo ưu tiên Cục sinh Mệnh; khi trích TB phải ghi đúng TB II, 1.4.)* |
| 5 | **Năm sinh – Cung Mệnh** (1.5) | **Âm Dương thuận lý** (năm Dương–Mệnh cung Dương hoặc Âm–Âm) giúp bộc lộ bản chất tự nhiên; **Nghịch lý** cần thời gian thích nghi và rèn nội lực. |
| 6 | **Chính tinh thủ Mệnh** (1.6) | Xét độ sáng (Miếu→Hãm) và ngũ hành **Chính tinh ↔ Bản Mệnh**: Đồng hành/Chính tinh sinh Mệnh = thuận; Mệnh sinh Chính tinh = hao tâm; Mệnh khắc Chính tinh = nhiều ma sát. **Mệnh Vô Chính Diệu** bắt buộc đối chiếu cung Thiên Di xung chiếu + trung/bàng tinh + Tuần/Triệt (TB II, 1.6, tr. 31–32). |
| 7 | **Mệnh – Thân** (1.7) | Mệnh = khung nền/tiền vận; Thân = xu hướng hành động & hậu vận (trọng dần từ trung niên). Cân đối 4 trạng thái: Mệnh–Thân đều sáng, Mệnh sáng–Thân yếu, Mệnh yếu–Thân sáng, Mệnh–Thân đồng cung (TB II, 4, tr. 52–55). |
| 8 | **Phúc Đức** (1.8) | Nền tinh thần, độ bền bỉ và nguồn lực âm thầm nâng đỡ hoặc làm giảm sức bật của Mệnh–Thân. |
| 9 | **Chính tinh 12 cung** (1.9) | Nguyên tắc **"đúng chỗ"**: Tài tinh cư Tài, Quý tinh cư Quan, Phúc tinh cư Phúc; lệch chỗ thì lực chuyển thành vòng vo hoặc đòi hỏi cách vận hành khác. |
| 10 | **Tứ Hóa năm sinh** (1.10) | Xét tính **"được việc"**: Hóa Quyền cư Quan, Hóa Lộc cư Tài…; Hóa Kỵ không mặc định xấu tuyệt đối mà chỉ điểm nghẽn/điểm bám cần tháo gỡ. |
| 11 | **Lục Sát & Phá/Bại tinh** (1.11) | Định vị Kình, Đà, Hỏa, Linh, Không, Kiếp trên 12 cung để đọc áp lực, bứt phá nóng/lạnh và điểm dễ hụt lực. |
| 12 | **Vận hạn** (1.12) | Đại hạn 10 năm (TB I, 10.1–10.2; III, 1) làm khung nền → Tiểu hạn năm (I, 10.3) → Lưu nguyệt (I, 10.4). Không lấy Lưu tinh đè mất cấu trúc gốc Mệnh–Thân–Đại hạn. |

### 1.2. Hệ quy chiếu không gian cung (TB I, 9.1–9.4, tr. 17–19)

| Quan hệ | Cấu trúc hình học | Vai trò trong Nam Phái |
|---|---|---|
| **Bản cung** | Chính cung đang luận | Trục nội tại, ưu tiên trọng số cao nhất. |
| **Xung chiếu (Đối cung)** | Cách 6 cung (Tý–Ngọ, Mão–Dậu…) | Tác động trực diện từ môi trường/đối tác; bắt buộc khi **Vô Chính Diệu**. |
| **Tam hợp chiếu** | Cách 4 cung (Thân–Tý–Thìn, Dần–Ngọ–Tuất, Hợi–Mão–Mùi, Tỵ–Dậu–Sửu) | Hợp thành **Tam Phương Tứ Chính** (Mệnh–Tài–Quan + Di): chân vạc năng lực và môi trường tác chiến. |
| **Giáp cung** | 2 cung kề trái–phải | Thế nâng đỡ/kẹp áp lực (vd: *Nhật Nguyệt giáp Mệnh* TB L4043–4053; *Tả Hữu/Xương Khúc/Khoa Quyền* giáp; *Kình Đà/Không Kiếp* giáp). |
| **Nhị hợp (Lục hợp)** | Tý–Sửu, Dần–Hợi, Mão–Tuất, Thìn–Dậu, Tỵ–Thân, Ngọ–Mùi | Liên kết âm thầm, cộng hưởng ngầm giữa 2 cung (TB I, 9.3–9.4). |

> **Cảnh báo kỹ thuật (erratum TB I, 9.4, L695–696):** Bản in/OCR 1956 ghi ví dụ *"Xem cung Sửu, phải xem cung Tý (xung chiếu), Dậu Mùi (tam hợp), Tý (nhị hợp)"* — lỗi in cổ! Chuẩn hình học bắt buộc trong code: **Sửu** → xung chiếu **Mùi**, tam hợp **Tỵ–Dậu**, nhị hợp **Tý**.

---

## 2. 14 Chính tinh & Ngũ bậc độ sáng (TB II, 2.1–2.5 & 3.1–3.14)

Nam Phái (*Tân Biên*) dùng **5 bậc độ sáng** (khác *Toàn Thư* có 7 bậc thêm *Lợi* và *Bất*):

| Bậc độ sáng | Định danh TB (II, 2.1–2.5) | Dịch sang ngôn ngữ đời sống (AI voice) |
|---|---|---|
| **Miếu địa** | Vị trí tốt đẹp nhất, như nơi sao được thờ kính | Năng lực bộc lộ trọn vẹn, **điểm tựa tự nhiên**, ít phải gồng. |
| **Vượng địa** | Vị trí thuận lợi | Phát huy rõ ràng, dễ gặp bối cảnh cộng hưởng tốt. |
| **Đắc địa** | Vị trí hợp với sao | Đủ dùng và vào guồng tốt nếu biết chọn đúng môi trường/cách làm. |
| **Bình hòa** | Không thêm sáng, không bị mờ ám | Trung tính: kết quả phụ thuộc nhiều vào **phụ tinh, Tứ Hóa và kỷ luật cá nhân**. |
| **Hãm địa** | Bất lợi, làm sao mờ ám | **Vùng ma sát / hao lực**: phải tự xoay xở nhiều hơn, dễ lệch nhịp nếu chạy theo bản năng; không đồng nghĩa "xấu vĩnh viễn". |

### Bảng độ sáng 14 Chính tinh theo *Tân Biên* (II, 3.1–3.14, L1233–1612)

| Chính tinh (Ngũ hành · Loại) | Miếu | Vượng | Đắc | Bình | Hãm |
|---|---|---|---|---|---|
| **Tử Vi** (Dương Thổ · Đế) | Dần, Thân, Tỵ, Ngọ | Thìn, Tuất | Sửu, Mùi | Tý, Mão, Dậu, Hợi | — |
| **Liêm Trinh** (Âm Hỏa · Tù) | Thìn, Tuất | Tý, Ngọ, Dần, Thân | Sửu, Mùi | — | Mão, Dậu, Tỵ, Hợi |
| **Thiên Đồng** (Dương Thủy · Phúc) | Dần, Thân | Tý | Mão, Tỵ, Hợi | — | Sửu, Thìn, Ngọ, Mùi, Dậu, Tuất |
| **Vũ Khúc** (Âm Kim · Tài) | Sửu, Thìn, Mùi, Tuất | Tý, Dần, Ngọ, Thân | Mão, Dậu | — | Tỵ, Hợi |
| **Thái Dương** (Dương Hỏa · Quý) | Tỵ, Ngọ | Dần, Mão, Thìn | Sửu, Mùi | — | Tý, Thân, Dậu, Tuất, Hợi |
| **Thiên Cơ** (Âm Mộc · Thiện) | Mão, Thìn, Dậu, Tuất | Tỵ, Thân | Tý, Sửu, Ngọ, Mùi | — | Dần, Hợi |
| **Thiên Phủ** (Âm Thổ · Tài/Quyền) | Tý, Dần, Ngọ, Thân | Thìn, Tuất | Tỵ, Mùi, Hợi | Sửu, Mão, Dậu | — |
| **Thái Âm** (Âm Thủy · Phú) | Dậu, Tuất, Hợi | Tý, Thân | Sửu, Mùi | — | Dần, Mão, Thìn, Tỵ, Ngọ |
| **Tham Lang** (Âm Thủy · Hung/Dục) | Sửu, Mùi | Thìn, Tuất | Dần, Thân | — | Tý, Mão, Tỵ, Ngọ, Dậu, Hợi |
| **Cự Môn** (Âm Thủy · Ám) | Mão, Dậu | Tý, Dần, Ngọ | Thân, Hợi | — | Sửu, Thìn, Tỵ, Mùi, Tuất |
| **Thiên Tướng** (Dương Thủy · Quyền) | Dần, Thân | Tý, Thìn, Ngọ, Tuất | Sửu, Tỵ, Mùi, Hợi | — | Mão, Dậu |
| **Thiên Lương** (Âm Mộc · Thọ/Ấm) | Thìn, Ngọ, Tuất | Tý, Dần, Mão, Thân | Sửu, Mùi | — | Tỵ, Dậu, Hợi |
| **Thất Sát** (Dương Kim · Quyền) | Tý, Dần, Ngọ, Thân | Tỵ, Hợi | Sửu, Mùi | — | Mão, Thìn, Dậu, Tuất |
| **Phá Quân** (Âm Thủy · Hao/Hung) | Tý, Ngọ | Sửu, Mùi | Thìn, Tuất | — | Dần, Mão, Tỵ, Thân, Dậu, Hợi |

> **Audit lệch dữ liệu trong `vanmenh/specs/axioms/nam-phai.json`:** Đối chiếu nhanh thấy bảng độ sáng code hiện khớp phần lớn TB nhưng khác ở một số ô cần Wave 2 kiểm tra (ví dụ: `Thiên Phủ` tại Sửu code ghi `Miếu` vs TB `Bình`; `Thiên Đồng` tại Dần/Thân trùng, tại Ngọ trùng `Hãm`; `Thái Dương` ngày/đêm chưa xét thêm quy tắc TB L1373/L1456 *Nhật sinh ban ngày / Nguyệt sinh ban đêm*).

---

## 3. Bốn thế cục Vòng Thái Tuế (Trụ cột *Nhân hòa* Nam Phái)

An theo Chi năm sinh, luôn đi **thuận** cho cả nam/nữ (TB I, 8.3, L337–342): *Thái Tuế → Thiếu Dương → Tang Môn → Thiếu Âm → Quan Phù → Tử Phù → Tuế Phá → Long Đức → Bạch Hổ → Phúc Đức → Điếu Khách → Trực Phù*.

Khung 4 tam hợp chân vạc đặc trưng của Nam Phái Việt Nam (cụ **Thiên Lương**, TL L749–760, L12378–12412, L17640–17690; bổ sung biệt danh phổ biến trong Nam Phái hiện đại):

| Thế cục | 3 sao chính trong tam hợp | Sao bổ trợ gắn kèm (theo TL) | Hình mẫu hành vi & Tâm thế | Ý nghĩa đời thường (tránh gán nhãn tốt/xấu) |
|---|---|---|---|---|
| **1. Tuế – Hổ – Phù** *(Chính vị · Đồng Âm Dương với tuổi)* | **Thái Tuế · Quan Phù · Bạch Hổ** | Long Trì – Phượng Các (*tú khí*), Hoa Cái | Chính danh, trọng nguyên tắc, có trách vụ, thẳng thắn biện luận | Dễ đứng vai cầm trịch/giữ chuẩn mực (luật, quản lý, học thuật); mặt cần tiết chế là **cứng nhắc, cái tôi lớn, dễ thị phi** khi đối đầu trực diện. |
| **2. Tang – Tuế – Điếu** *(Đối lập trực diện Thái Tuế)* | **Tang Môn · Tuế Phá · Điếu Khách** | **Thiên Mã** (độc quyền bồi đắp nghị lực cho tam hợp này — TL L17646–17649) | Trăn trở, không vừa lòng với hiện trạng, bươn chải, phản biện mạnh | Động lực **cải tiến & xoay sở giỏi trong nghịch cảnh**; mặt cần giữ là **tránh nản chí, lo xa quá mức hoặc bất mãn vô ích**. |
| **3. Đào – Không – Sát** *(hay Dương – Tử – Phúc · Nghịch lý Âm Dương nhưng được ưu đãi)* | **Thiếu Dương · Tử Phù · Phúc Đức** *(phối **Đào Hoa · Thiên Không · Kiếp Sát**)* | Tứ Đức (*cảnh tỉnh chữ Đức* — TL L17655–17658) | Nhanh nhạy, mưu lược, sắc sảo, dễ chiếm ưu thế sớm | Giỏi thích nghi, sáng tạo, nắm cơ hội nhanh; mặt phải canh giữ là **tự mãn, tham quá tầm với, thành bại chớp nhoáng** nếu thiếu kiểm chứng. |
| **4. Âm – Long – Trực** *(Nghịch lý Âm Dương · Vị thế chịu thiệt)* | **Thiếu Âm · Long Đức · Trực Phù** | **Hồng Loan / Thiên Hỉ** (nâng đỡ tinh thần — TL L17659–17675) | Nhẫn nhịn, thiện chí, giữ hòa khí, làm việc thầm lặng | Hợp vai trò hậu cần, chăm sóc, xây nền bền; mặt cần luyện là **biết đặt ranh giới và tự bảo vệ công sức**, tránh âm thầm chịu thiệt rồi ôm ấm ức. |

> **Lưu ý kiểm định trích dẫn:** Tên gọi `Tuế–Hổ–Phù` và `Âm–Long–Trực` xuất hiện trực tiếp trong TL; tên gọn `Tang–Tuế–Điếu` và `Đào–Không–Sát` là **thuật ngữ tổng hợp phổ biến của Nam Phái hậu bối** (không gán trực tiếp như trích dẫn nguyên văn của TB 1956 — TB chỉ liệt kê tên vòng sao ở I, 8.3).

---

## 4. Vòng Tràng Sinh, Vòng Bác Sỹ & Lục Cát / Lục Sát / Bại tinh

### 4.1. Hai vòng phụ cốt lõi cân bằng cung độ

| Vòng sao | Nguyên tắc an (TB I, 8.4–8.5) | Thứ tự 12 sao | Vai trò trong Nam Phái |
|---|---|---|---|
| **Tràng Sinh** *(khí lực chu kỳ)* | Khởi **Tràng Sinh** theo **Cục**: Thủy/Thổ tại Thân, Mộc tại Hợi, Kim tại Tỵ, Hỏa tại Dần. Dương nam/Âm nữ **thuận**, Âm nam/Dương nữ **nghịch**. | Tràng Sinh, Mộc Dục, Quan Đới, Lâm Quan, Đế Vượng, **Suy**, Bệnh, Tử, Mộ, Tuyệt, Thai, Dưỡng *(TB L364 in sót chữ "Suy" — `nam-phai.json` đã đúng đủ 12)* | Đo **nhịp sức bật và sức bền** của một cung (khởi phát → cực thịnh → thu gom → ủ mầm), không xem "Tử/Tuyệt" là chết chóc. |
| **Bác Sỹ** *(hệ Lộc Tồn — ứng xử & phúc lực)* | Khởi **Bác Sỹ** đồng cung **Lộc Tồn** (theo Can năm). Dương nam/Âm nữ **thuận**, Âm nam/Dương nữ **nghịch**. | Bác Sỹ, Lực Sĩ, Thanh Long, Tiểu Hao, Tướng Quân, Tấu Thư, Phi Liêm, Hỷ Thần, Bệnh Phù, Đại Hao, Phục Binh, **Quan Phủ** *(TB L356 in nhầm "Quan Phù" trùng Thái Tuế)* | Tinh chỉnh **cách vận hành nguồn lực & giao tiếp**: văn/mưu (Bác Sỹ, Tấu Thư), sức bật (Lực Sĩ, Tướng Quân), lưu chuyển hao/tụ (Tiểu/Đại Hao), điểm rò rỉ (Bệnh Phù, Phục Binh, Quan Phủ). |

### 4.2. Cân bằng Lục Cát – Lục Sát – Bại tinh (TB II, 3.14–3.45)

- **Lục Cát (nâng đỡ, khuếch đại chính tinh):** `Tả Phụ – Hữu Bật` (nhân lực/đồng đội), `Văn Xương – Văn Khúc` (học thuật/ngôn ngữ/thẩm mỹ), `Thiên Khôi – Thiên Việt` (quý nhân/cơ hội mở cửa). Thiếu Lục Cát thì chính tinh sáng vẫn dễ phải **tự lực cánh sinh**.
- **Lục Sát (ma sát, xung lực đột biến — hai chiều):**
  - *Cương/Tức thời:* `Kình Dương` (trước Lộc Tồn), `Hỏa Tinh`, `Linh Tinh` (đột phá, áp lực nóng, dễ vội).
  - *Âm/Kéo dài:* `Đà La` (sau Lộc Tồn — dây dưa, ì trệ), `Địa Không – Địa Kiếp` (bẻ lái đột ngột, tư duy khác lối, rủi ro hao hụt nếu chạy theo lòng tham).
  - *Nguyên tắc cân bằng Nam Phái:* Chính tinh Miếu/Vượng/Đắc đi cùng Sát đắc địa có thể thành **động lực phá vỡ thế bế tắc** (vd: Vũ Khúc sáng gặp Sát — TB L1349; Thiên Tướng sáng chế Sát — TB L1545). Chính tinh Hãm gặp Sát Hãm mới tăng rủi ro trượt dài.
- **Bại tinh (hao tán năng lượng nền, tâm lý):** `Đại Hao – Tiểu Hao` (chi tiêu/luân chuyển), `Tang Môn – Bạch Hổ` (lo âu/căng thẳng nội tâm), `Thiên Khốc – Thiên Hư` (bộc lộ cảm xúc, tiếng nói/khúc mắc tinh thần). Tác động nhẹ khi đi riêng, mạnh khi tụ chùm tại hạn yếu.

---

## 5. Tuần Trung Không Vong & Triệt Lộ Không Vong (TB I, 8.37 & II, 3–4)

### 5.1. Quy tắc an (luôn đóng **giữa 2 cung liền kề** — bộ Nhị Không)

- **Tuần Trung Không Vong (theo tuần giáp 10 năm):** `Giáp Tý–Quý Dậu` → **Tuất–Hợi**; `Giáp Tuất–Quý Mùi` → **Thân–Dậu**; `Giáp Thân–Quý Tỵ` → **Ngọ–Mùi**; `Giáp Ngọ–Quý Mão` → **Thìn–Tỵ**; `Giáp Thìn–Quý Sửu` → **Dần–Mão**; `Giáp Dần–Quý Hợi` → **Tý–Sửu**.
- **Triệt Lộ Không Vong (theo Can năm sinh):** `Giáp–Kỷ` → **Thân–Dậu**; `Ất–Canh` → **Ngọ–Mùi**; `Bính–Tân` → **Thìn–Tỵ**; `Đinh–Nhâm` → **Dần–Mão**; `Mậu–Quý` → **Tý–Sửu**.

### 5.2. Cơ chế tác động lên Chính tinh & Thời vận

| Tổ hợp | Tác động chuẩn TB & Nam Phái | Cách diễn giải đời thường |
|---|---|---|
| **Chính tinh Miếu / Vượng + Tuần/Triệt** | Giảm/che lấp độ sáng, khó bộc lộ trơn tru (vd: Thái Dương/Thái Âm sáng TB L1379, L1463; Tướng gặp Tuần/Triệt TB L1560). | Có năng lực nhưng **khó mở khóa sớm hoặc bị bối cảnh cản bước**; cần kiên nhẫn, rèn nền lâu dài thay vì nóng vội. |
| **Chính tinh Hãm / Sát tinh Hãm + Tuần/Triệt** | **Chế ngự & cứu giải**: làm mờ bớt nét xấu, giúp Thái Dương/Thái Âm hãm phản sáng (TB L1383, L1467); kìm Tham Đào (TB L4905); giảm trở lực hạn xấu (TB III, 3.2.48–49). | Tạo **"bộ phanh" tự nhiên**: hạn chế bốc đồng, buộc đi đường vòng chắc chắn hơn để về sau đỡ vấp. |
| **Mệnh Vô Chính Diệu + Tuần/Triệt** | Cách cục quan trọng cần có án ngữ để tụ khí (`Mệnh Tuần Thân Triệt` / `Mệnh Triệt Thân Tuần`, TB L2697–2756). | Khởi đầu dễ chênh vênh, thiếu trục cố định, nhưng càng trải nghiệm càng linh hoạt và ổn định dần. |
| **Triệt vs Tuần theo thời gian** | **Quy ước truyền khẩu Nam Phái hiện đại** *(không ghi cứng mốc "30 tuổi" trong TB gốc — phải gắn nhãn `editorial_synthesis`)*: **Triệt** chặt mạnh giai đoạn **tiền vận** rồi nhả dần; **Tuần** ảnh hưởng **nhẹ hơn nhưng kéo dài âm ỉ suốt đời** (nặng hơn về trung–hậu vận). | Đọc thành **nhịp mở khóa theo giai đoạn**: Triệt = "khó đầu, thoáng sau"; Tuần = "đều tay, luôn cần chừa biên an toàn". |

---

## 6. Bảng Tứ Hóa Nam Phái & Khác biệt giữa các bản sách

Đối chiếu trực tiếp từ 4 nguồn: **TB** (L509–519), **TT** (`zh_ziwei_doushu_quanshu.md`), **TL** (`vi_tu_vi_nghiem_ly_toan_thu_thien_luong.md`), và **repo `specs/axioms/*.json`**:

| Can | Hóa Lộc | Hóa Quyền | Hóa Khoa | Hóa Kỵ | Đồng thuận / Sai khác |
|---|---|---|---|---|---|
| **Giáp** | Liêm Trinh | Phá Quân | Vũ Khúc | Thái Dương | Thống nhất |
| **Ất** | Thiên Cơ | Thiên Lương | Tử Vi | Thái Âm | Thống nhất |
| **Bính** | Thiên Đồng | Thiên Cơ | Văn Xương | Liêm Trinh | Thống nhất |
| **Đinh** | Thái Âm | Thiên Đồng | Thiên Cơ | Cự Môn | Thống nhất |
| **Mậu** | Tham Lang | Thái Âm | Hữu Bật | Thiên Cơ | Thống nhất *(chú ý TB/TT dùng Hữu Bật, khác một số phái)* |
| **Kỷ** | Vũ Khúc | Tham Lang | Thiên Lương | Văn Khúc | Thống nhất |
| **Canh** ★ | Thái Dương | Vũ Khúc | **Thái Âm** *(TB, TT, Trung Châu)* / **Thiên Đồng** *(TL, `nam-phai.json`)* | **Thiên Đồng** *(TB, TT, Trung Châu)* / **Thái Âm** *(TL, `nam-phai.json`)* | **⚠️ DISPUTED (`VM-CC-091`):** TB gốc ghi **Nhật–Vũ–Âm–Đồng**! |
| **Tân** | Cự Môn | Thái Dương *(TB L517 in nhầm Thiên Lương)* | Văn Khúc | Văn Xương | Thống nhất *(lỗi in cổ TB)* |
| **Nhâm** ★ | Thiên Lương | Tử Vi | **Tả Phụ** *(TB, TL, Trung Châu, `toan-thu.json`)* / **Thiên Phủ** *(TT, `nam-phai.json`)* | Vũ Khúc | **⚠️ DISPUTED (`VM-CC-092`):** TB gốc ghi **Lương–Tử–Tả–Vũ**! |
| **Quý** ★ | Phá Quân | Cự Môn | Thái Âm | Tham Lang | Thống nhất giữa TB, TT, Trung Châu & code |

> **Phát hiện nghiêm trọng cần Wave 2 xử lý:** Hai file `vanmenh/specs/axioms/nam-phai.json` và `toan-thu.json` đang **đảo ngược Khoa/Kỵ Can Canh và Khoa Can Nhâm** so với tên gọi *Tân Biên* và *Toàn Thư*:
> - Nếu `nam-phai` neo chuẩn **Tân Biên (1956)** → phải dùng **Canh: Nhật–Vũ–Âm–Đồng** và **Nhâm: Lương–Tử–Tả–Vũ**.
> - Nếu `nam-phai` neo chuẩn **Thiên Lương** cho Canh → phải khai báo minh bạch *"Tứ Hóa Canh theo Thiên Lương (Nhật–Vũ–Đồng–Âm)"*, TUYỆT ĐỐI không ghi nguồn *Tân Biên* cho hai ô này.

---

## 7. Quy chuẩn chống pha tạp (Anti-Contamination Boundary)

Khi `school === 'nam-phai'`, AI & retriever **BẮT BUỘC CHẶN** các khái niệm/ký hiệu thuộc **Bắc Phái Phi Tinh / Khâm Thiên Tứ Hóa**:

| Yếu tố BỊ CẤM lọt vào luận giải Nam Phái | Thay bằng ngôn ngữ chuẩn Nam Phái |
|---|---|
| `Sinh Niên A / B / C / D` (Lộc A, Quyền B, Khoa C, Kỵ D) | **Hóa Lộc / Hóa Quyền / Hóa Khoa / Hóa Kỵ năm sinh** (không đánh chữ A/B/C/D). |
| `Cung Can Phi Hóa` (*"Cung Mệnh phi Lộc nhập Tài"*, *"Can Tài phi Kỵ xung Quan"*, truy chuỗi `Lộc chuyển Kỵ`, `Kỵ nhập Kỵ xuất`) | Xét **Tứ Hóa an theo Can năm sinh** + **cấu trúc Tam Phương Tứ Chính, Xung chiếu, Giáp cung, Nhị hợp**. *(Ngoại lệ: chỉ nêu "Tứ Hóa của Đại hạn/Lưu niên" nếu người dùng bật chế độ vận hạn.)* |
| `Tự Hóa Ly Tâm` / `Tự Hóa Hướng Tâm` / `Chân Mệnh Kỵ` / `Lai Nhân Cung` | Không dùng; không suy diễn dòng chảy phi tinh giữa các cung. |
| Quy tắc **"chỉ 18 sao"** (14 chính tinh + Tả Hữu Xương Khúc) | Nam Phái bắt buộc tích hợp **hệ trăm sao có chọn lọc**: Vòng Thái Tuế, Vòng Tràng Sinh, Vòng Bác Sỹ, Lục Cát, Lục Sát, Bại tinh, **Tuần/Triệt**, Đào/Hồng/Hỷ/Mã/Hình/Riêu. |
| Trích dẫn `VM-BP-*` hoặc `Khâm Thiên Tứ Hóa` | Lọc cứng `silo === 'nam-phai'` (và rule `TB` / `TL` đã xác minh); tuyệt đối không trộn rule `bac-phai-phi-tinh`. |

---

## 8. AI System Prompt Rubric & Mẫu Trích Dẫn (Sẵn dùng cho Wave 2)

### 8.1. Khối chỉ dẫn hệ thống (`SCHOOL_METHODOLOGY_PROMPTS['nam-phai']`)

```text
TRƯỜNG PHÁI ĐANG CHỌN: TỬ VI NAM PHÁI (chuẩn Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang, phối chiếu vòng Thái Tuế theo cụ Thiên Lương).

THỨ TỰ LUẬN BẮT BUỘC:
1. Khung nền: Mệnh–Cục sinh/khắc, Âm Dương thuận/nghịch lý, thế đứng Mệnh–Thân và Phúc Đức (nêu rõ nếu Mệnh Vô Chính Diệu).
2. Thế cục vòng Thái Tuế (Tuế–Hổ–Phù / Tang–Tuế–Điếu / Đào–Không–Sát / Âm–Long–Trực) để định vị tâm thế ứng xử.
3. Chính tinh thủ cung + độ sáng (Miếu/Vượng/Đắc/Bình/Hãm), nối Tam Phương Tứ Chính, Xung chiếu, Giáp cung và Nhị hợp (nếu có dữ liệu).
4. Cân bằng Lục Cát, Lục Sát, Bại tinh, Vòng Tràng Sinh / Bác Sỹ, Tứ Hóa NĂM SINH và Tuần/Triệt.
5. Vận hạn (nếu câu hỏi về thời điểm): Đại hạn làm nền → Tiểu hạn / Lưu niên làm điểm kích hoạt.

RÀNG BUỘC NGÔN TỪ & CHỐNG PHA TẠP:
- TUYỆT ĐỐI KHÔNG dùng khái niệm Bắc Phái Phi Tinh: không nhắc A/B/C/D, không nói "Cung Can phi Lộc/Quyền/Khoa/Kỵ nhập cung X", không nói "Tự Hóa Ly/Hướng Tâm", "Lai Nhân Cung", "Lộc chuyển Kỵ".
- TUYỆT ĐỐI KHÔNG chấm điểm `/100`, không dùng xác suất giả tạo, không phán định tuyệt đối (bệnh tật, tuổi thọ, phá sản, ly hôn, sinh tử).
- Luôn nêu song hành **điểm tựa** và **ma sát** thực tế. Dịch mọi sao/cách cục thành hành vi đời thường trước khi dẫn chứng cổ.
- Với Can Canh và Can Nhâm: tuân thủ đúng cấu hình Tứ Hóa trong [DỮ LIỆU LÁ SỐ]; nếu có sai khác giữa Tân Biên, Toàn Thư và Thiên Lương, chỉ ghi chú ngắn gọn 1 câu khách quan, không tự đổi sao.
```

### 8.2. Cặp mẫu Diễn giải Đời thường ↔ Trích dẫn chuẩn

| Ngữ cảnh | Câu đời thường (Plain Vietnamese) | Nhãn trích dẫn chuẩn (kiểu `tanBien.ts`) |
|---|---|---|
| **Chính tinh sáng + Tuần/Triệt** | *"Nền tảng có thực lực nhưng giống động cơ khỏe bị đặt bộ hãm gió ở chặng đầu: muốn bật nhanh dễ thấy vướng, đi chậm và chắc thì bền hơn."* | `Tân Biên, phần II mục 3.5/3.8` *(khi là Nhật/Nguyệt sáng gặp Tuần/Triệt)* · *Lời diễn giải của ứng dụng* |
| **Chính tinh Hãm / Sát tinh** | *"Tổ hợp này không khóa bạn vào thất bại; nó báo vùng phải tự rèn kỷ luật cao hơn vì chạy theo cảm xúc dễ hao sức."* | `Tân Biên, phần II mục 2.5` *(định danh Hãm địa)* · *Lời diễn giải của ứng dụng* |
| **4 thế cục Vòng Thái Tuế** | *"Bạn mang tâm thế Tang–Tuế–Điếu: ít chịu yên với khuôn cũ, càng gặp việc khó càng bật ra cách xoay sở, miễn là đừng để nỗi lo xa bào mòn sức."* | `Thiên Lương — Nghiệm Lý Toàn Thư` *(thế tam hợp Tuế Phá – Thiên Mã)* · *Tổng hợp Nam Phái* |
| **Mệnh Vô Chính Diệu** | *"Cung Mệnh không có chính tinh chủ đạo nên bạn linh hoạt theo môi trường; cần mượn trục đối cung Thiên Di và xem có Tuần/Triệt giữ nền hay không trước khi kết luận."* | `Tân Biên, phần II mục 1.6 (tr. 31–32) & mục 4` |
| **Canh / Nhâm Tứ Hóa tranh biện** | *"Với tuổi này, các bản sách cổ có hai cách an Khoa/Kỵ khác nhau; phần luận giữ nguyên cấu hình bạn đang chọn trên lá số để không rối mạch."* | `Đối chiếu nguồn · TB I, tr. 13 vs Toàn Thư / TL` · `VM-CC-091` / `VM-CC-092` |
| **Quy tắc không có trong TB gốc** | *"Kinh nghiệm Nam Phái thường ví Triệt tác động rõ ở tiền vận rồi giảm dần, còn Tuần kéo dài nhẹ hơn xuyên suốt."* | `Tổng hợp truyền khẩu Nam Phái (editorial_synthesis)` — *không gán trực tiếp nguyên văn TB 1956* |

### 8.3. Checklist nghiệm thu cho `readingVerifierV2.ts` / Unit tests

- [ ] Output khi `school === 'nam-phai'` **không chứa** regex: `/\b(Sinh Niên\s*[ABCD]|Tự Hóa\s*(Ly|Hướng)\s*Tâm|phi\s+(Hóa\s+)?(Lộc|Quyền|Khoa|Kỵ)\s+(nhập|vào|xung)|Lai Nhân Cung|Lộc chuyển Kỵ)\b/i`.
- [ ] Output **không chứa** `/\d+\s*\/\s*100/` hoặc khẳng định định mệnh cấm.
- [ ] Mọi trích dẫn `Tân Biên` chỉ dùng đúng **mục/tr.** trong `tanBienIndex` (`TB01–TB14`) và **không gán** `Triệt 30 tuổi`, `Đào–Không–Sát`, hay `Canh Đồng Khoa Âm Kỵ` là nguyên văn của *Tân Biên 1956*.
- [ ] Quyết định dứt điểm lỗi đảo `Canh`/`Nhâm` giữa `vanmenh/specs/axioms/nam-phai.json` và `toan-thu.json` (và đồng bộ lại `VM-CC-091`, `VM-CC-092`).
