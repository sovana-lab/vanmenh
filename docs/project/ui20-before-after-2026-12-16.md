# BEFORE (`1ff941b`) vs AFTER (`84ed5be`) Side-by-Side Reading Comparison — 3 Synthetic Charts

- **Baseline Commit (BEFORE):** `1ff941b08b3cbab10097f87ed63e0b70b9224709` (`before_baseline_charts.json`)
- **Integrated Commit (AFTER):** `84ed5be` (`after_84ed5be_charts.json`)
- **Deterministic Engine Invariance:** All 3 synthetic charts produce **100% identical `chartSha256`** hashes between `1ff941b` and `84ed5be` (zero astronomical/an-sao drift).
- **Privacy & Verification:** 100% synthetic profiles, **0** PII keys in every grounded evidence packet, **15/15** grounded topic drafts verified (`verified: true`), and **100%** MCP payloads strictly `< 12,000 B`.

---

## High-Level Delta Summary

| Synthetic Chart | Metric | BEFORE (`1ff941b`) | AFTER (`84ed5be`) |
| --- | --- | --- | --- |
| **Chart A** (`1994-05-19 21:30`, Nữ, Đà Nẵng) | Grounded topics (`verified=true`) | `2` (`phu-the`, `nghe-nghiep`) | **`5`** (`ban-than`, `nghe-nghiep`, `tai-dien`, `phu-the`, `theo-nam`) |
| | Bát Tự cross-checks (*Tử Bình Chân Thuyên*) | `2` (`nghe`, `tinh-cam`) | **`5`** (+ `ban-than: khac_huong`, `tai-dien: thieu_can_cu`, `theo-nam: thieu_can_cu`) |
| | Bản thân matched rules / DOM lines | `1` rule (`II.4.2.11`) / `7` lines | **`5`** rules (`4.2.11`, `4.2.2`, `19.2.5`, `19.2.23`, `ZBZQ`) / **`33`** lines |
| | Theo năm (2026) matched rules / DOM lines | `1` (`III.1.1–1.2`) / `4` lines | **`3`** (`1.1–1.2`, `III.4.1`, `III.4.3`) + Bát Tự / **`22`** lines |
| | MCP / Agent Oracle payload | *(2 topics only)* | **`10,385 B`** (`grounded: 4,099 B`, `< 12 KB`, 0 PII) |
| **Chart B** (`1990-03-15 00:30`, Nam, Hà Nội) | Grounded topics (`verified=true`) | `2` (`phu-the`, `nghe-nghiep`) | **`5`** (all 5 non-health topics) |
| | Bản thân chapter (`Mệnh Mão Cự–Cơ`) | **`supported=false` (abstained)** / `2` lines | **`supported=true`** (`II.4.2.10` + `ZBZQ thieu_can_cu`; `19.2.7` cleanly blocked by `Linh Tinh`!) / **`15`** lines |
| | Tài–Điền chapter (`Tuần`/`Triệt` blocked) | `supported=false` (abstained) | **`supported=false` (preserved clean abstention)** + verified `tai-dien` packet (`rules=[]`) |
| | Theo năm (2026) matched rules / Bát Tự / DOM lines | `2` (`1.1–1.2`, `3.2.11`) / `NONE` / `9` lines | **`7`** (`1.1–1.2`, `3.2.11`, `3.2.22`, `4.1`, `4.3`, `4.4`, `ZBZQ`) / **`cung_huong`** / **`37`** lines |
| | MCP / Agent Oracle payload | *(2 topics only)* | **`9,950 B`** (`grounded: 3,794 B`, `< 12 KB`, 0 PII) |
| **Chart C** (`1997-04-20`, `UNKNOWN`, Nam, Hà Nội) | Grounded topics (`verified=true`, clean `unknown_hour`) | `2` (`phu-the`, `nghe-nghiep`) | **`5`** (all 5 cleanly abstaining, `rules=[]`, `excerpts=0`) |
| | Day-Only 3-pillar *Tử Bình Chân Thuyên* reading | Bare 3-pillar list (`10` DOM lines, 0 observations) | **`date-only-bazi-observations`** (5 hour-invariant observations) + **`date-only-bazi-caveats`** (3 caveats) (`22` DOM lines; 0 fake 12 palaces, 0 Thân Vượng/Nhược) |
| | MCP / Agent Oracle payload | *(2 topics only)* | **`4,818 B`** (`grounded: 1,587 B`, `< 12 KB`, 0 PII) |

---

## 1. Chart A — Verbatim BEFORE vs AFTER (`1994-05-19 21:30`, Nữ, Đà Nẵng)

- **Chart SHA-256:** `538cd4f3aa0cf1f50deab2a0a03f0d5cd873c49bfdcf4739356657faf198b6ba` *(unchanged)*
- **Key Placements:** Mệnh Ngọ (`Liêm Trinh Vượng Hóa Lộc`, `Thiên Tướng Vượng`, tam phương hội đủ `Khoa–Quyền–Lộc` & `Thiên Phủ` tam hợp chiếu); Bát Tự `Giáp Tuất / Kỷ Tỵ / Ất Tỵ / Đinh Hợi` (`Thân Nhược`, Tỵ–Hợi lục xung vào nguyệt lệnh).

### Excerpt 1A — Chương **Bản thân** (`ban-than`)

#### BEFORE (`1ff941b`) — `1` rule, `grounded=NONE`, `baziCrossCheck=NONE` (`7` DOM lines)
> Cung Mệnh tại chi Ngọ: Thiên Tướng (Vượng) cư trực tiếp (đồng cung với Liêm Trinh (Vượng, Hóa Lộc)).
> Nguồn mô tả khí chất thiên về đôn hậu, thẳng thắn, coi trọng chừng mực và hình thức; chuộng sự rõ ràng trong cách cư xử. Đây là diễn ý tính cách tham khảo, không gán nhãn cố định hay dự báo giàu sang, tuổi thọ.
> Thân cư cung Phu Thê (Thìn): theo mục 4.1.1, từ 30 tuổi trở đi cần xét thêm cung Thân nhưng vẫn giữ gốc cung Mệnh.
> `[Mở rộng] Xem cơ sở Mệnh` — Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ sáng tại mục 3.11.

#### AFTER (`84ed5be`) — `5` rules (`II.4.2.11` + `II.4.2.2` + `II.19.2.5` + `II.19.2.23` + `ZBZQ`), `grounded=ban-than (verified)`, `baziCrossCheck=khac_huong` (`33` DOM lines)
> *(Giữ nguyên nền Thiên Tướng `II.4.2.11`, đồng thời mở rộng thêm 3 lớp nguồn Tân Biên đã xác minh + 1 đối chiếu độc lập Tử Bình Chân Thuyên:)*
>
> **+ Mục `II.4.2.2` (Liêm Trinh Vượng, Hóa Lộc):**
> Cung Mệnh tại chi Ngọ: Liêm Trinh (Vượng, Hóa Lộc) cư trực tiếp (đồng cung với Thiên Tướng (Vượng)).
> Nguồn mô tả khí chất thẳng thắn, coi trọng nguyên tắc, dám xông xáo và có tinh thần kỷ luật cao nhưng dễ nóng nảy khi gặp chuyện trái ý. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay biến cố.
> Tận dụng sự quyết liệt cho mục tiêu rõ ràng, đồng thời đặt khoảng dừng trước khi phản hồi lúc căng thẳng. Thân cư cung Phu Thê (Thìn): theo mục 4.1.1, từ 30 tuổi trở đi cần xét thêm cung Thân nhưng vẫn giữ gốc cung Mệnh.
>
> **+ Mục `II.19.2.5` (Cách Quý cục Phủ Tướng Triều Viên):**
> Cung Mệnh tại chi Ngọ: Thiên Tướng (Vượng) cư trực tiếp (đồng cung với Liêm Trinh (Vượng, Hóa Lộc)).; có Thiên Phủ tam hợp chiếu
> Cách Quý cục Phủ Tướng Triều Viên tại Mệnh: nguồn ghi nhận thế ổn định về uy tín cá nhân, dễ nhận được sự tin cậy trong công việc và quan hệ xã hội. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.
>
> **+ Mục `II.19.2.23` (Cách Quý cục Khoa Quyền Lộc Củng / Tam Kỳ Gia Hội):**
> Cung Mệnh (Ngọ) hội đủ Hóa Khoa, Hóa Quyền và Hóa Lộc trong tam phương tứ chính
> Cách Quý cục Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội) tại Mệnh: nguồn ghi nhận sự bổ trợ đồng đều giữa học vấn, năng lực điều hành và cơ hội phát triển nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị hay tài sản.
>
> **+ Đối chiếu độc lập Bát Tự (*Tử Bình Chân Thuyên*) — `Khác hướng giữa Tử Vi và Bát Tự`:**
> Bát Tự (nhật chủ Ất, trụ tháng Kỷ Tỵ · Thương Quan) gặp lục xung giữa chi tháng Tỵ và chi giờ Hợi đánh trực tiếp vào nguyệt lệnh mà không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, xung/hình vào đề cương là yếu tố phá cách khiến nhịp tự chủ và định hướng dễ biến động.
> Hai hệ cho hai góc nhìn khác nhau trên chủ đề Bản thân: Tử Vi nghiêng về nét điềm ổn hoặc thế đứng sáng, trong khi Bát Tự theo Tử Bình Chân Thuyên lại lưu ý điểm phá cách, thiếu căn hoặc giằng co cần tự điều tiết. Không gộp thành một điểm trung bình; nên đọc song song điều kiện của từng nguồn.
> Tác động tới gợi ý thực hành: Tử Vi (cung Mệnh (Ngọ)) nghiêng về chiều thuận nhưng Bát Tự (nhật chủ Ất (Thân Nhược), trụ tháng Kỷ Tỵ (Bính · Thương Quan), gặp lục xung giữa chi tháng Tỵ và chi giờ Hợi) lưu ý áp lực hoặc xung khắc trên chủ đề Bản thân, nên kiểm chứng điều kiện thực tế theo từng chặng ngắn thay vì dựa trọn vào chiều thuận của một hệ.
> `[Mở rộng] Xem cơ sở đối chiếu Bát Tự (bản thân)` — Tử Bình Chân Thuyên, mục Luận hình xung hội hợp giải pháp.

### Excerpt 1B — Chương **Theo năm** (`theo-nam`, năm 2026 Bính Ngọ)

#### BEFORE (`1ff941b`) — `1` generic scope line, `grounded=NONE`, `baziCrossCheck=NONE`
> Năm 2026, đại hạn đặt nền dài hạn ở chủ đề cung Phu Thê; tiểu hạn năm hướng việc xem vào chủ đề cung Phúc Đức. Đây là phạm vi cần xem, chưa kết luận sự việc sẽ xảy ra.

#### AFTER (`84ed5be`) — `+ III.4.1 Lưu Thái Tuế`, `+ III.4.3 Lưu Lộc Tồn – Không Kiếp/Song Hao`, `+ Bát Tự annual cross-check`, `grounded=theo-nam (verified)`
> *(Giữ nguyên khung `III.1.1–1.2`, bổ sung Sao lưu động `III.4` và Bát Tự lưu niên độc lập:)*
>
> **+ Mục `III.4.1` (Lưu Thái Tuế):**
> Sao lưu động năm 2026 (Bính Ngọ) — Lưu Thái Tuế nhập cung Mệnh (Ngọ)
> Lưu Thái Tuế năm 2026 đi vào cung Mệnh (Ngọ): nguồn ghi nhận các diễn biến đáng chú ý trong năm thường xoay quanh chủ đề của cung chứa Lưu Thái Tuế (song hành cùng cung Tiểu hạn và nền Đại hạn 10 năm). Đây là phạm vi cần quan tâm theo năm, chưa tự kết luận thuận hay bất lợi.
>
> **+ Mục `III.4.3` (Lưu Lộc Tồn đồng cung Đại Hao — nhắc quản trị ngân sách, phi định mệnh):**
> Sao lưu động năm 2026 (Bính Ngọ) — Lưu Lộc Tồn tại cung Huynh Đệ (Tỵ) đồng cung Đại Hao
> Lưu Lộc Tồn gặp Đại Hao đồng cung tại cung Huynh Đệ (Tỵ): nguồn lưu ý dòng tiền dễ phát sinh khoản chi ngoài dự tính hoặc tâm lý bận tâm về tài chính trong phạm vi chủ đề cung này của năm xem hạn. Đây là điểm nhắc quản trị ngân sách, không dự báo thất thoát cố định.
>
> **+ Đối chiếu độc lập Bát Tự (*Tử Bình Chân Thuyên*) — `Thiếu căn cứ để đối chiếu hai hệ`:**
> Bát Tự năm 2026 (Bính Ngọ, can Bính · Thương Quan) không rơi vào nhóm Hỷ Thần trợ cách hay Kỵ Thần phá cách dứt khoát và không xung phá trụ tháng; giữ ở mức tham khảo trung hòa theo Tử Bình Chân Thuyên. *(Kèm lưu ý mốc đổi năm Bát Tự tính từ tiết Lập Xuân.)*

---

## 2. Chart B — Verbatim BEFORE vs AFTER (`1990-03-15 00:30`, Nam, Hà Nội)

- **Chart SHA-256:** `32baa9b7ba4af062df8ce577e08d0e16f73be2e73018f50503d8846dd5a44844` *(unchanged)*
- **Key Placements:** Mệnh đồng cung Thân tại Mão (`Cự Môn Miếu`, `Thiên Cơ Miếu`, phụ tinh có `Linh Tinh` — nên cách `II.19.2.7 Cự Cơ Mão Dậu` bị chặn chính xác, trong khi `II.4.2.10 Cự Môn` khớp sạch!); Tài Bạch Hợi gặp `Tuần`, Điền Trạch Ngọ gặp `Triệt` (tiếp tục giữ kỷ luật tạm dừng đọc); Tiểu hạn 2026 tại Phụ Mẫu Thìn (`Thiên Tướng Vượng`, `Tử Vi Vượng`, `Văn Khúc Đắc`); Bát Tự `Canh Ngọ / Kỷ Mão / Kỷ Mão / Giáp Tý` (`Thân Nhược`, lưu niên 2026 `Bính Ngọ` mang `Chính Ấn` Hỷ Thần).

### Excerpt 2A — Chương **Bản thân** (`ban-than`): Từ **Tạm dừng trống (`supported=false`)** → **Có luận giải nguồn + Đối chiếu Bát Tự (`supported=true`)**

#### BEFORE (`1ff941b`) — `supported=false`, `grounded=NONE`, `baziCrossCheck=NONE`
> Chưa có quy tắc nguồn đã rà cho Mệnh, Thân hoặc Phúc Đức ở lá số này. Cung Mệnh tại chi Mão có chính tinh cư trực tiếp là Cự Môn (Miếu), Thiên Cơ (Miếu), nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho Mệnh. Cung Phúc Đức tại chi Tỵ có chính tinh cư trực tiếp là Thiên Lương (Hãm), nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho Phúc Đức.

#### AFTER (`84ed5be`) — `supported=true` (`II.4.2.10` + `II.4.1.1` + `ZBZQ thieu_can_cu`), `grounded=ban-than (verified)`
> Cung Mệnh tại chi Mão: Cự Môn (Miếu) cư trực tiếp (đồng cung với Thiên Cơ (Miếu)).
> Nguồn mô tả khả năng quan sát, xét đoán sắc sảo và lối diễn đạt mạch lạc, thuyết phục; tại Tý/Ngọ mang nét tài năng ẩn sâu cần đúng dịp hoặc cơ chế mở khóa mới phát huy hết. Đây là diễn ý tính cách tham khảo.
> Dùng thế mạnh phân tích và ngôn ngữ để làm rõ vấn đề, đồng thời chú ý chọn thời điểm và tông giọng tránh tạo cảm giác tranh cãi. Thân đồng cung Mệnh: theo mục 4.1.1, khi xem giai đoạn từ 30 tuổi trở đi, nguồn vẫn tập trung ngay tại cung Mệnh.
> `[Mở rộng] Xem cơ sở Mệnh` — Cự Môn cư trực tiếp tại Mệnh Mão, độ Miếu. Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.10 và 4.1.1; đối chiếu độ Miếu tại mục 3.10. Đây là diễn ý.
>
> **+ Đối chiếu độc lập Bát Tự (*Tử Bình Chân Thuyên*) — `Thiếu căn cứ để đối chiếu hai hệ`:**
> Bát Tự (nhật chủ Kỷ, trụ tháng Kỷ Mão · Thất Sát) gặp tương hình Tý–Mão giữa chi tháng Mão và chi giờ Tý đánh trực tiếp vào nguyệt lệnh mà không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, xung/hình vào đề cương là yếu tố phá cách khiến nhịp tự chủ và định hướng dễ biến động.
> Phần Tử Vi (cung Mệnh (Mão)) hiện chỉ nêu phạm vi hoặc tín hiệu đan xen, chưa đủ chốt cùng hướng hay khác hướng với Bát Tự (...). Giữ riêng từng dữ kiện, không tự gán đồng thuận.

*(Ghi chú kỷ luật chặn sát tinh: Cung Mệnh có `Linh Tinh` đồng cung nên cách `II.19.2.7 Cự Cơ Mão Dậu` — vốn đòi hỏi sạch lục sát — được chặn chặt ở cả Web lẫn Server; chương `Tài–Điền` có Tuần/Triệt vẫn giữ nguyên tạm dừng sạch, không suy diễn.)*

### Excerpt 2B — Chương **Theo năm** (`theo-nam`, năm 2026 Bính Ngọ): Từ `2` mục lẻ → `7` lớp đối chiếu đạt **`Cùng hướng giữa Tử Vi và Bát Tự`**

#### BEFORE (`1ff941b`) — `III.1.1–1.2` + `III.3.2.11` only (`9` DOM lines, `baziCrossCheck=NONE`, `grounded=NONE`)
> Năm 2026, đại hạn đặt nền dài hạn ở chủ đề cung Điền Trạch; tiểu hạn năm hướng việc xem vào chủ đề cung Phụ Mẫu. Đây là phạm vi cần xem, chưa kết luận sự việc sẽ xảy ra.
> Tiểu hạn năm 2026 — Cung Phụ Mẫu tại chi Thìn: Thiên Tướng (Vượng) cư trực tiếp (đồng cung với Tử Vi (Vượng)).
> Thiên Tướng (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn nhận xét thuận nhịp cho việc mưu sự trong phạm vi cung nhập hạn, tác động rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả hay tài lộc.

#### AFTER (`84ed5be`) — `+ III.3.2.22 Văn Khúc`, `+ III.4.1 Lưu Thái Tuế`, `+ III.4.3 Lưu Lộc Tồn`, `+ III.4.4 Lưu Thiên Mã–Mã/Lộc`, `+ Bát Tự cung_huong` (`37` DOM lines, `grounded=theo-nam verified`)
> *(Giữ nguyên `III.1.1–1.2` và `III.3.2.11 Thiên Tướng`, đồng thời bổ sung đầy đủ lớp phụ tinh nhập hạn, 3 Sao lưu động sạch và đối chiếu Bát Tự cùng hướng:)*
>
> **+ Mục `III.3.2.22` (Văn Khúc Đắc địa nhập hạn):**
> Tiểu hạn năm 2026 — Cung Phụ Mẫu tại chi Thìn: Văn Khúc (Đắc) cư trực tiếp (đồng cung với Thiên Tướng (Vượng), Tử Vi (Vượng)).
> Văn Xương / Văn Khúc ở vị trí Đắc địa khi nhập hạn, sạch sát tinh và Hóa Kỵ: nguồn ghi nhận dấu hiệu thuận cho học tập, thi cử, viết lách và mưu sự trong phạm vi cung nhập hạn (rõ thêm nếu Văn Khúc đồng cung Vũ Khúc). Đây là diễn ý tham khảo, không bảo đảm kết quả thi cử.
>
> **+ Mục `III.4.1` (Lưu Thái Tuế):**
> Sao lưu động năm 2026 (Bính Ngọ) — Lưu Thái Tuế nhập cung Điền Trạch (Ngọ) (...)
>
> **+ Mục `III.4.3` (Lưu Lộc Tồn đồng cung Đại Hao):**
> Sao lưu động năm 2026 (Bính Ngọ) — Lưu Lộc Tồn tại cung Phúc Đức (Tỵ) đồng cung Đại Hao (...) Đây là điểm nhắc quản trị ngân sách, không dự báo thất thoát cố định.
>
> **+ Mục `III.4.4` (Lưu Thiên Mã – Mã/Lộc tại Tứ Sinh sạch Tuần/Triệt):**
> Sao lưu động năm 2026 (Bính Ngọ) — Lưu Thiên Mã tại cung Nô Bộc (Thân) đồng cung Thiên Mã cố định, Lộc Tồn cố định
> Lưu Thiên Mã gặp Thiên Mã cố định, Lộc Tồn cố định đồng cung tại cung Nô Bộc (Thân), sạch Tuần/Triệt và sát tinh: nguồn ghi nhận dấu hiệu chuyển động mạnh và thuận lợi để mở rộng công việc, giao dịch hoặc tài chính gắn với phạm vi cung này trong năm xem hạn. Đây là diễn ý tham khảo theo năm, không bảo đảm kết quả.
>
> **+ Đối chiếu độc lập Bát Tự (*Tử Bình Chân Thuyên*) — `Cùng hướng giữa Tử Vi và Bát Tự`:**
> Bát Tự năm 2026 (Bính Ngọ) mang can Bính (Chính Ấn) thuộc nhóm Hỷ Thần trợ cách cục nguyệt lệnh Mão (Thất Sát), chi Ngọ không xung/hình chi tháng hay chi ngày và không phạm Kỵ Thần; theo Luận hành vận (L310, L318, L354), nền vận năm nghiêng về nhịp thuận và dễ triển khai kế hoạch có trật tự.
> Đối chiếu độc lập trên năm 2026 cho thấy cả Tử Vi và Bát Tự đều nghiêng về nhịp năm tương đối thuận cho việc triển khai có trật tự. Đây là sự tương đồng giữa hai khung tham chiếu cổ điển, không phải dự báo chắc chắn hay nhãn tốt/xấu cố định. Lưu ý mốc đổi năm Bát Tự tính từ tiết Lập Xuân.

---

## 3. Chart C — Verbatim BEFORE vs AFTER (`1997-04-20`, `UNKNOWN`, Nam, Hà Nội)

- **Chart SHA-256:** `982c821c282efc0b0c845964814a7eddbf07cab14edfaa3d56f4222a801adb17` *(unchanged)*
- **Invariants Verified:** **0** fake 12-palace cards, **0** Thân Vượng/Nhược labels, **5/5** grounded topics cleanly abstaining (`fallbackReason=unknown_hour`, `rules=[]`, `excerpts=0`, `verified=true`), MCP **`4,818 B`**.

#### BEFORE (`1ff941b`) — Bare 3-pillar list (`10` DOM lines, no classical observations)
> `# Bạn có thể đọc gì từ ngày sinh?`
> Mỗi mốc năm, tháng và ngày gồm một cặp can–chi; hai hình ảnh đi kèm biểu thị hành của từng phần trong cặp. Khi chưa rõ giờ sinh, hệ thống dùng 12 giờ làm mốc tính tham khảo, không coi đó là giờ sinh của bạn.
> **Trụ:** Năm → Đinh Sửu · lửa và đất | **Trụ:** Tháng → Giáp Thìn · cây và đất | **Trụ:** Ngày → Nhâm Thìn · nước và đất
> Gần thời điểm chuyển tiết khí, mốc năm hoặc tháng có thể đổi theo giờ sinh; gần 23 giờ, mốc ngày cũng có thể đổi tùy quy ước tính.
> Chưa có giờ sinh nên bài đọc này chưa hiển thị 12 cung và phần luận công việc, tình cảm hay từng năm.

#### AFTER (`84ed5be`) — Rich Hour-Invariant 3-Pillar *Tử Bình Chân Thuyên* Reading (`22` DOM lines, `date-only-bazi-observations` + `date-only-bazi-caveats`)
> *(Giữ nguyên 3 trụ Năm/Tháng/Ngày + lời giữ ranh giới không hiển thị 12 cung, đồng thời bổ sung ngay khối quan sát 3 trụ theo Tử Bình Chân Thuyên và 3 giới hạn bắt buộc:)*
>
> `## Quan sát Bát Tự từ 3 trụ đã biết (Tử Bình Chân Thuyên)`
> - **Trục Nhật chủ (Can ngày):** Nhật chủ (can ngày) là Nhâm thuộc Dương Thủy — đây là trục gốc để định thập thần của cả lá số trong Bát Tự (thuần mô tả cấu trúc can–chi theo mục Luận thập can thập nhị chi, không dự báo tính cách hay cát hung cố định).
> - **Bản khí nguyệt lệnh (Chi tháng):** Chi tháng Thìn mang bản khí Mậu (Thất Sát), trong Tử Bình Chân Thuyên (L98–L104) thuộc nhóm nghịch dụng (Sát, Thương, Kiếp/Nhận). Đây mới là gốc nguyệt lệnh ở tầng 3 trụ; trụ Giờ vẫn có thể làm thấu tàng can phụ (dụng thần biến hóa) hoặc quyết định thành/bại toàn cục.
> - **Mùa sinh (Đắc lệnh / Thất lệnh):** Xét riêng mùa sinh theo chi tháng Thìn, nhật chủ Nhâm đang ở trạng thái thất lệnh theo tiết khí (chi tháng không cùng hành hay sinh trực tiếp cho Nhật chủ). Tuy nhiên Tử Bình Chân Thuyên (L74–L76) nhấn mạnh *'đắc thời bất tất vượng, thất thời bất tất nhược'*, nên không suy từ mùa sinh sang kết luận độ mạnh yếu cuối cùng khi thiếu trụ Giờ.
> - **Thông căn Nhật chủ trong 3 địa chi đã biết:** Trong 3 địa chi đã biết (Sửu–Thìn–Thìn), nhật chủ Nhâm đã ghi nhận khinh căn (Sửu, Thìn, Thìn); trụ Giờ vẫn có thể bổ sung trọng căn hoặc gây hình/xung vào các chi này.
> - **Tương tác giữa 3 địa chi (chờ trụ Giờ xác định):** Riêng giữa 3 địa chi Năm–Tháng–Ngày (Sửu–Thìn–Thìn) đang có tương tác: tương/tự hình Thìn–Thìn (Tháng–Ngày). Đây chỉ là quan sát cấu trúc 3 trụ chưa chốt thành/bại, vì chi Giờ có thể tạo lục hợp/tam hợp giải xung hoặc làm phát sinh tương tác mới (L86–L94).
>
> `[Mở rộng] Giới hạn và ranh giới khi thiếu trụ Giờ`
> - **Ranh giới khung 23:00–24:00 (giờ Tý muộn / Dạ Tý):** đối chiếu *Trích Thiên Tủy*, mục Sinh thời L2433–L2435.
> - **Ranh giới 12 Tiết Khí (đặc biệt Lập Xuân):** mốc trụ Tháng/Năm đổi đúng phút giao tiết.
> - **Biên độ thay đổi do thiếu trụ Giờ:** không suy đoán giờ sinh khi chưa xác thực (*Luận thời thuyết dĩ ngoa truyền ngoa*, L386).
---

## 4. Kiểm toán từng assertion của 12 ca web nền (`1ff941b` & `84ed5be`)

Chạy trọn bộ 94 tệp test web offline tại `84ed5be` (`apps/web/tests/*.test.*`, 0 TCP listener): **703 đạt / 12 lỗi / 0 bỏ qua** (84 tệp xanh, 10 tệp có lỗi — **0 lỗi phát sinh mới**, khớp 12/12 ca nền từ `1ff941b`).
- **Phân loại 12/12 assertion:** **0 lỗi người dùng chạm được (`REAL_USER_BUG`)** · **12 kỳ vọng cũ trái quyết định sản phẩm có chủ đích (`INTENTIONAL_PRODUCT_CHANGE`)**, giữ nguyên tệp test và không hạ chuẩn:
  - `a541cb2` (1): `ai-master-prompt-ui.test.tsx:216` (bỏ nút `Chia sẻ` trên thân bài đọc UI-16; xuất AI trên bàn/công cụ vẫn đạt).
  - `d13f1c8` (2): `m1-regression.test.tsx:148` (`Gieo Quẻ Ngay` trên landing) & `west-and-legacy-removal.test.tsx:90` (`world-switch-west` header UI-17).
  - `d402219` (6): `hopban-and-patterns.test.tsx:310` & `multi-profile-hopban.test.tsx:136` (chính sách không nâng giờ cũ/thiếu `hourOrigin: 'entered'`), `lunar-rectification.test.tsx:361` (đổi CTA `TIME_WINDOW` sang đọc theo ngày), `methodology-and-rectification.test.tsx:66` & `resilience.test.tsx:158` (thay quiz 12 lá số cũ bằng `HourSourceCheck`), `spatial-overhaul.test.tsx:60` (không tin `hosp=1` trên URL).
  - `a909fa7` (3 — **đính chính** ghi chú dòng 25 của `ui20-qa-night-2026-12-15.md` vốn ghi nhầm `7719d88`): `story-insight-card.test.tsx:62,128,183` (bỏ `daily-briefing-story-btn` khi tinh gọn bài đọc liên tục).
