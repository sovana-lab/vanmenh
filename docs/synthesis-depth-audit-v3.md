# Báo Cáo Kiểm Toán Chiều Sâu Luận Giải v3 (Research-First Depth Audit)

**Mục tiêu:** Giải quyết dứt điểm nhận xét *"phần luận không khó hiểu nhưng cũng không có giá trị sâu"* trên `api/_lib/expertSynthesis.ts` và `api/_lib/expertQa.ts`, đồng thời giữ nguyên cấu trúc 2 tầng, giọng văn bình tĩnh, chuẩn mực Tử Vi học thuật, không nặng mùi AI và giữ ngân sách payload `expertReport` `<= 60 KB` raw / `<= 14 KB` gzip (`<= 13,600 B` trên bộ kiểm chuẩn T4 27 lá số).

---

## 1. Hồ Sơ 3 Lá Số Kiểm Toán Trước Khi Sửa Mã (BEFORE Audit)

Ba lá số đa dạng về vùng miền, múi giờ lịch sử, thế đứng sao, trường phái và ngành nghề:

| Ký hiệu | Hồ sơ | Bối cảnh thiên văn & Âm lịch | Trường phái & Ngành | Cấu trúc Mệnh – Thân – Đại Hạn 2026 |
|---|---|---|---|---|
| **Chart A** | Nam `1968-03-12 00:30` tại **Sài Gòn** | `VN_HISTORICAL` (`+08:00`, Miền Nam trước 1975), TST `23:26:49`, ÂL `13/2/1968` | `nam-phai` · `finance_business` | Mệnh `Mão` (`Thất Sát (H), Vũ Khúc (Đ)`), Thân cư `Mệnh`, `Thủy nhị cục`, Đại Hạn `52–61t` (`2019–2028`) tại `Nô Bộc (Thân)`, tuổi âm `59`. |
| **Chart B** | Nam `1994-05-22 14:05` tại **Hà Nội** | `VN_HISTORICAL` (`+07:00`), TST `14:11:48`, ÂL `12/4/1994` | `nam-phai` · `engineering_tech` | Mệnh `Tuất` (`Thiên Đồng (H)`), Thân cư `Phúc Đức (Tý)`, `Hỏa lục cục`, Đại Hạn `26–35t` (`2019–2028`) tại `Phúc Đức (Tý)`, tuổi âm `33`. |
| **Chart C** | Nữ `2004-10-07 20:40` tại **Huế** | `VN_HISTORICAL` (`+07:00`), TST `21:02:39`, ÂL `24/8/2004` | `bac-phai-phi-tinh` · `law_governance` | Mệnh **Vô Chính Diệu** tại `Tuất` (mượn `Thiên Cơ (M), Thiên Lương (M)` đối cung `Thìn`), Thân cư `Phu Thê (Thân)`, `Hỏa lục cục`, Lai Nhân Cung tại `Mệnh (Tuất)`, Đại Hạn `16–25t` (`2019–2028`) tại `Huynh Đệ (Dậu)`, tuổi âm `23`. |

**Đo payload nền (trước nâng cấp):**
- Chart A (`raw=49,976 B`, `gzip=12,190 B`)
- Chart B (`raw=48,816 B`, `gzip=12,038 B`)
- Chart C (`raw=49,947 B`, `gzip=12,023 B`)
- T4 27-chart matrix: `maxRaw = 50,827 B`, `maxGzip = 12,720 B` (`W1_2078_HP_TT`), biên dự phòng gzip trước ngưỡng `13,600 B` là **~880 B**.

---

## 2. Các Điểm Nông / Barnum Phát Hiện Trên Prose Hiện Tại (BEFORE)

### 2.1 Thiếu nhân quả liên cung (*Tam Phương Tứ Chính · Đối Cung · Tứ Hóa*)
- **Chart A · Chương 1 P2:** *"Trục Mệnh – Thiên Di (Dậu): ra ngoài cần chuẩn bị kỹ và giữ phong thái điềm đạm."* → Câu khung rập khuôn (Chart B cũng ra gần như y hệt), không chỉ ra đối cung `Thiên Di` thực sự có sao gì, tam hợp `Quan Lộc (Phá Quân – Tử Vi)` và `Tài Bạch (Liêm – Tham Hóa Lộc)` chi phối ra sao.
- **Chart A · Chương 2 P2:** *"Chiếu Mệnh (Mão) và Tài Bạch (Hợi): được trợ lực từ Hồng Loan, Thiên Khôi... Lưu ý Quả Tú dễ gây áp lực cạnh tranh hoặc giấy tờ."* → Không giải thích vì sao `Quan Lộc` mạnh (`81/100`), gán nhầm `Quả Tú` vào áp lực giấy tờ/cạnh tranh, và bỏ qua `Tham Lang Hóa Lộc` tại `Tài Bạch` tam hợp về.
- **Chart B · Chương 3 P1 & Aspect `money-habit`:** *"Vì có sao hao tán (Song Hao hoặc Không Kiếp) góp mặt..."* → Nói mơ hồ dạng *"hoặc"* dù trong cung đã biết đích xác là `Địa Kiếp, Bạch Hổ`, và chưa nối sang `Phúc Đức (Tý)` (`Thái Dương Hãm Hóa Kỵ`, `35/100`) đang xung chiếu trực tiếp vào `Tài Bạch (Ngọ)`.

### 2.2 Đứt gãy với Đại Vận hiện hành & biến động Lưu Niên (`annualDelta` / `targetYear`)
- `sovana@0.3.1` đã tách rạch ròi điểm bất biến bản cung (`score`) và độ dịch Lưu Niên theo năm (`annualDelta` / `annualScore`):
  - Chart A năm 2026: `Tài Bạch: 61 (-6)` (Lưu Niên Hóa Kỵ vào `Liêm Trinh` tại `Tài Bạch`), `Điền Trạch: 56 (+3)`.
  - Chart B năm 2026: `Mệnh: 58 (+4)`, `Tử Tức: 96 (-6)`.
  - Chart C năm 2026: `Huynh Đệ (cung Đại Hạn hiện hành): 80 (-6)`, `Phúc Đức: 72 (+4)`.
- Tuy nhiên các Chương 1–5 và 4 mục trả lời Q&A **hoàn toàn bỏ qua** độ dịch Lưu Niên năm `targetYear`, cũng không neo người đọc vào pha Đại Hạn hiện tại (mở rộng / củng cố / thận trọng).
- Thậm chí **Chart A (tuổi âm 59)** vẫn nhận lời khuyên *"sau khi đủ kinh nghiệm thực chiến (thường từ 27–32 tuổi trở lên)"* (Chương 2) và *"kết hôn từ khoảng 26–30 tuổi trở đi"* (Chương 4) vì không kiểm tra `nominalAge` / `activeDh`.

### 2.3 Bỏ qua bối cảnh `careerCategory` & thiếu khung nhận thức song sinh (*twin-chart framing*)
- Cả 3 ngành khác hẳn nhau (`finance_business` ở Chart A, `engineering_tech` ở Chart B, `law_governance` ở Chart C) đều nhận chung một khuôn văn nghề nghiệp – tài chính theo sao chính tinh, không đối chiếu `careerCategory`.
- Thiếu lời rào trung thực ngay trong Chương 1 & Q&A rằng lá số phản ánh **khuynh hướng cấu trúc và nhịp thời vận** (hai người sinh đôi cùng giờ vẫn khác nhau do gia cảnh, ngành nghề và lựa chọn cá nhân).

### 2.4 Bắc Phái Phi Tinh chưa chạy nhân quả Phi Tứ Hóa & Lưu Nguyệt thực chất
- Trên **Chart C (`activeSilo: 'bac-phai-phi-tinh'`)**:
  - Tuy `sovana-kernel` đã tính đầy đủ `laiNhanCung` (`Mệnh tại Tuất`, Lục Nội, 2 nội / 2 ngoại), `outboundPhiTinhByBranch` (`Tài Bạch Canh Ngọ` phi `Thái Dương Hóa Lộc` nhập `Quan Lộc` và `Thiên Đồng Hóa Kỵ` nhập `Phúc Đức` xung đối cung `Tài Bạch`), `tuHoaByBranch` (`Tự Hóa Ly Tâm / Hướng Tâm`), và `luuNguyetSihua` 12 tháng,
  - Nhưng **Chương 1–6 và `expertQa.ts` đều dùng chung khuôn Nam Phái**, không hề đọc chuỗi **Phi Lộc – Phi Kỵ**, **Lai Nhân Cung Thể/Dụng**, hay **Lưu Nguyệt Hóa Lộc / Hóa Kỵ** theo từng tháng!

### 2.5 Lỗi diễn đạt & chữ lặp cần dọn sạch
- `"mô tả mẫu bạn đời bạn đời thường có học thức"` (Chart A Ch4 P1 — lặp chữ `"bạn đời"`).
- `"gắn chặt với mảng mệnh"`, `"gắn chặt với mảng phúc đức"`, `"ở mảng nô bộc"` (nghe máy móc).
- `". anh kiếm được"` (viết thường sau dấu chấm trong Q&A `tien-bac`).
- Trích nguyên văn Bát Tự quá cổ điển thiếu diễn giải đời thường (`"Mậu Thổ tháng Tỵ Kiến Lộc hỏa viêm thổ táo..."` ở Chart B Ch5 P2).

---

## 3. Kiến Trúc Nâng Cấp v3 & Kiểm Soát Ngân Sách Gzip

1. **Bộ trợ giúp nhân quả dùng chung (`api/_lib/expertSynthesis.ts`, xuất cho `expertQa.ts`):**
   - `getCareerContextLens(careerCategory)`: ánh xạ 5 nhóm ngành trên UI sang mô hình vai trò, cấu trúc dòng tiền và điểm cần phòng ngừa theo ngành.
   - `describeCrossPalaceCausality(...)`: nối sao bản cung với **Đối Cung**, **Tam Hợp** (kèm cát/sát tinh thực tế) và **Tứ Hóa bản mệnh**.
   - `describePhiTinhPalaceCausality(...)`, `describeLaiNhanCungVi(...)`, `describePhiTinhLuuNguyetTriggers(...)`: nhánh **Bắc Phái Phi Tinh** thực thụ (Lai Nhân Cung Thể/Dụng, cung nào phi Lộc về đâu, cung nào phi Kỵ xung cung nào, Tự Hóa Ly Tâm/Hướng Tâm, Nhập Khố và các tháng Lưu Nguyệt Hóa Lộc / Hóa Kỵ).
   - `describeTimingAnchor(...)`: neo pha **Đại Hạn hiện hành** (`startAge–endAge`, năm dương lịch, pha mở rộng / củng cố / thận trọng), **Đại Hạn Tứ Hóa** (nếu chạm cung đang xét) và biến thiên **Lưu Niên năm `targetYear`** (`annualDelta` / `annualScore` bằng tiếng Việt đời thường, tuyệt đối không lộ tên biến kỹ thuật).
2. **Giữ trần gzip `<= 13,600 B` (T4) & `<= 14,000 B` (Bắc Phái):**
   - Loại bỏ câu lặp giữa `bottomLineVi`, `sixAspects` và `paragraphsVi`; thay bằng câu giàu thông tin nhân quả, súc tích, không thêm văn mẫu dài dòng.
   - Giữ `oneMinuteVerdictVi` gọn để `/api/agent` giữ trần `< 12,000 B`.

---

## 4. Kết Quả Kiểm Chứng Sau Nâng Cấp (AFTER)

### 4.1 Đo Payload `expertReport` (Trước vs Sau)

| Hồ sơ / Bộ kiểm chuẩn | Raw (BEFORE) | Raw (AFTER) | Gzip (BEFORE) | Gzip (AFTER) | Ngưỡng tối đa |
|---|---:|---:|---:|---:|---|
| **Chart A** (`Sài Gòn 1968 · Nam Phái · Tài chính`) | `49,976 B` | `52,781 B` | `12,190 B` | `12,484 B` | `<= 60 KB` raw / `<= 14 KB` gz |
| **Chart B** (`Hà Nội 1994 · Nam Phái · Kỹ thuật`) | `48,816 B` | `51,666 B` | `12,038 B` | `12,398 B` | `<= 60 KB` raw / `<= 14 KB` gz |
| **Chart C** (`Huế 2004 VCD · Bắc Phái · Pháp chế`) | `49,947 B` | `53,479 B` | `12,023 B` | `12,517 B` | `<= 60 KB` raw / `<= 14 KB` gz |
| **T4 27-Chart Max** (`W1_2078_HP_TT`) | `50,827 B` | `53,860 B` | `12,720 B` | `13,137 B` | `<= 60 KB` raw / `<= 13,600 B` gz |

### 4.2 Trích Đoạn Đối Chiếu BEFORE vs AFTER — Chart C (`2004-10-07 20:40 F Huế`, Vô Chính Diệu, `bac-phai-phi-tinh`, `law_governance`)

**BEFORE — Chương 3 (`tai-san`) & Chương 6 (`van-han`):**
> **Ch3 P1:** *"Tài Bạch tại Ngọ có Vô Chính Diệu (mượn Thiên Đồng (Vượng), Thái Âm (Miếu) từ đối cung); thói quen tài chính là thu nhập ổn dần theo độ trưởng thành; cần tránh chi tiêu theo tâm trạng hoặc đầu tư quá tin người. Thiên Tài giúp nguồn thu chính và uy tín cá nhân ổn định."*
> **Ch6 P3:** *"Năm 2026 (Bính Ngọ): tháng sáng nên chốt việc là T4, T10, T11; tháng cần giữ nhịp thận trọng là T1."*

**AFTER — Chương 3 (`tai-san`) & Chương 6 (`van-han`):**
> **Ch3 P1–P3:** *"Tài Bạch tại Ngọ (Vô Chính Diệu (mượn Thiên Đồng (Vượng), Thái Âm (Miếu) từ đối cung)): thu nhập ổn dần theo độ trưởng thành; cần tránh chi tiêu theo tâm trạng hoặc đầu tư quá tin người. Tài Bạch (Canh) phi Thái Dương Hóa Lộc nhập Quan Lộc (Dần), phi Thiên Đồng Hóa Kỵ nhập Phúc Đức xung ngược lại bản cung; đồng thời chịu Phụ Mẫu phi Hóa Kỵ (Thái Âm) xung từ Phúc Đức. ... Ở góc độ Quản trị · Pháp chế: dòng tiền vững nhất đến từ hợp đồng cố vấn định kỳ và sự kín kẽ chứng từ; tuyệt đối tránh hợp tác mập mờ làm tổn hại uy tín. Trên nền Đại Hạn 16–25 tuổi (2019–2028) tại Huynh Đệ — giai đoạn mở rộng, năm 2026 giữ nhịp ổn định (75/100)."*
> **Ch6 P3:** *"Năm 2026 (Bính Ngọ) Lưu Niên nhập Tài Bạch (ổn định ở 75/100), Lưu Hóa Lộc ở Phúc Đức, Lưu Hóa Kỵ đặt cảnh giác ở Huynh Đệ. Tháng sáng nên chốt việc là T4, T10, T11; tháng cần giữ nhịp thủ là T1. Nhịp Lưu Nguyệt năm 2026: tháng sáng Lộc rơi vào T1 ÂL (Thái Dương Hóa Lộc nhập Quan Lộc), T2 ÂL (Cự Môn Hóa Lộc nhập Quan Lộc); tháng cần kềm nhịp Kỵ là T1 ÂL (Thiên Đồng Hóa Kỵ xung từ Phúc Đức), T5 ÂL (Thái Dương Hóa Kỵ nhập Quan Lộc)."*

### 4.3 Tổng Kết Kiểm Chứng Toàn Bộ
- `pnpm install --frozen-lockfile`: OK (using `sovana-geo-time@0.3.1`, `sovana-kernel@0.3.1`, `sovana-solver@0.3.1`)
- `pnpm run validate:data`: `1,683` KB rules + `96` rectification questions OK
- `pnpm run typecheck`: API + web + workspace packages OK (`0` errors)
- `pnpm run test:server`: 10/10 files, `72 passed | 1 skipped (73)`
- `pnpm run test:diff`: 2/2 files, `7 passed | 3 skipped (10)`

