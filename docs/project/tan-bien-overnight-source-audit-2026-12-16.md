# Kiểm toán Toàn bộ 511 Nhánh Tân Biên, Mục lục 973 Vị trí, Dị bản Toàn Thư & Bát Tự Tử Bình (16/12/2026)

- **Nguồn chính Tử Vi:** *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang, bản 1956), 16.345 dòng thực tế (`LF`).
- **Đối chiếu dị bản Tử Vi:** *Tử Vi Đẩu Số Toàn Thư* (Minh bản) & *Tử Vi Đẩu Số Toàn Tập* — giữ tách bạch từng phái, **không hòa dị bản thành một luật**.
- **Nguồn độc lập Bát Tự:** *Tử Bình Chân Thuyên* (Thẩm Hiếu Chiêm, 686 dòng) kèm đối chiếu riêng *Uyên Hải Tử Bình* / *Trích Thiên Tủy* khi ghi chú ngoại lệ — **tuyệt đối không dùng Tân Biên làm căn cứ cho Bát Tự**.
- **Chính sách dữ liệu:** Không chép nguyên văn sách vào repo; giữ nguyên `III.3.2.16–18` là `thieu_nguon=yes`; khóa cứng 55/55 mục `Tật Ách (II.11)` ở `bi_chan=yes` (`supported: false`, chỉ nêu dữ kiện văn hóa).

## 1. Hoàn tất đối chiếu 511/511 nhánh tồn (Ma trận 821 nhánh / 642 mục duy nhất)

Sau khi hợp nhất 3 gói kiểm toán độc lập không trùng lặp (`186` Mệnh/Phúc/Điền/Tài + `134` Quan/Phu Thê/Theo năm + `191` Phụ Mẫu/Nô Bộc/Thiên Di/Tử Tức/Huynh Đệ) và xác minh trực tiếp toàn bộ `55/55` dòng `Tật Ách (II.11)`:

| Trạng thái (6 trạng thái tường minh) | Số nhánh (trên 821) | Số mục duy nhất (trên 642) | Ghi chú |
| --- | ---: | ---: | --- |
| `da_lap_chi_muc` | **818** | **639** | Toàn bộ mục có văn bản trong 12 cung + `III.1–III.3` |
| Chỉ lập chỉ mục chưa đối chiếu | **0** | **0** | Giảm từ **511 → 0** |
| `doi_chieu` | **818** | **639** | 100% nhánh có văn bản đã đối chiếu dòng nguồn (gồm 55/55 `II.11` đã rà ranh giới an toàn) |
| `tich_hop` *(mốc trước Lô 18–19)* | **164** | **77** | Sẽ cập nhật tiếp sau khi hợp nhất các lô code triển khai |
| `kiem_thu` *(mốc trước Lô 18–19)* | **119** | **65** | Có đối chứng WASM+DOM |
| `bi_chan` | **330** | **323** | 100% `tich_hop=no, kiem_thu=no` (y tế/tự sát `II.11`, mê tín `II.7.34–62`, định kiến giới/đếm con/yểu tử, định tính chưa định lượng, lỗi in, tổ hợp toán học bất khả thi) |
| `thieu_nguon` | **3** | **3** | `III.3.2.16`, `III.3.2.17`, `III.3.2.18` (khuyết bản scan gốc 1956, không bịa) |

**Phân hoạch rời (821 nhánh):** `chỉ lập chỉ mục (0) + đối chiếu chưa tích hợp (324) + tích hợp chưa WASM+DOM (45) + đã kiểm WASM+DOM (119) + bị chặn (330) + thiếu nguồn (3) = 821`.

## 2. Kiểm kê Mục lục toàn sách (973 vị trí) vs Ma trận

Chi tiết từng dòng nằm tại [tan-bien-toc-missing-2026-12-16.csv](tan-bien-toc-missing-2026-12-16.csv):

- **Đã phủ trong ma trận (`II.4–II.15`, `III.1–III.3`):** `651/651` tiêu đề có văn bản (kèm 1 tiểu mục câu mở đầu `II.14.11` L13462–13464 ghi nhận cần giữ chặn định kiến giới).
- **Nhóm (a) — Có trong sách nhưng CHƯA nằm trong ma trận 12 cung (108 locator + 1 tiểu mục):**
  - `III.4` (5 locator, `L15903–15981`): **9 Sao lưu động** (Lưu Thái Tuế, Tang, Hổ, Khốc, Hư, Lộc Tồn, Kình, Đà, Thiên Mã) — ưu tiên cao cho chương *Theo năm* vì WASM đã tính sẵn `palace.luuDongTinh`.
  - `II.19` (55 locator, `L14474–14637`): **Phân cục** (Phú/Quý/Bần tiện/Tạp cục).
  - `II.17` (5 locator): **Phụ luận Mệnh–Thân**; `II.16` (6): Mùa sinh & giờ sinh; `II.18` (3): Phụ luận Tử Tức; `II.20` (16): Hạng người (hỗn hợp nghề & an toàn); `II.21` (10): Tiểu nhi (cần rào chắn nhi khoa); `II.22` (8): Bản Mệnh Ngũ Hành.
- **Nhóm (b) — Nền tảng / Lập thành / Từ điển sao / Ngoài phạm vi (211 locator + 2 mục đầu sách):** `I.1–I.11` (84), `II.1–II.3` (111), `II.23` (4), `III.5` tử vong/đám tang (7 — chặn vĩnh viễn), `III.6` 4 lá số mẫu (5), mục lục đầu sách in lặp x2 và bỏ sót `II.15`, `II.23`.
- **Nhóm (c) — Khuyết bản scan in gốc (3 locator):** `III.3.2.16–18`.

## 3. Lỗi in, tổ hợp toán học bất khả thi & ranh giới an toàn đã chứng minh

- **Tật Ách (`II.11` — 55/55 chặn tuyệt đối):** Xác nhận 3 mục mang nội dung tự sát (`II.11.2.1`, `11.2.13`, `11.2.18`), bệnh nặng/ung thư/sản khoa/bạo lực, lời trấn an y tế sai lệch (`II.11.1.1–10`) và lỗi in copy-paste `II.11.2.42 Thiên Khôi` chép nguyên văn từ `11.2.9 Thiên Tướng`. Chương `suc-khoe` giữ `supported: false` chỉ nêu dữ kiện văn hóa.
- **Lỗi in / chép nhầm đã phát hiện trên văn bản 1956:**
  - `II.7.7 L9315`: Thiên Phủ "đơn thủ Dần/Thân" (bất khả thi — Dần/Thân luôn Tử–Phủ; đơn thủ đúng là Tỵ/Hợi).
  - `II.6.1.7 L8164`: Thiên Phủ "Tướng đồng cung" (Phủ–Tướng luôn cách 4 cung); `II.6.1.10/12` và `II.10.12` chép nhầm đoạn Thái Dương vào Cự Môn/Thiên Lương; `II.10.8` Thái Âm + Lương đồng cung bất khả thi.
  - `III.3.2.23 L15639` in `Thiên Khốc` thay vì `Thiên Khôi`; `III.3.2.12 L15539` in `Tý, Hợi` thay vì `Tỵ, Hợi`; `II.8.6/8.8` in `Cơ–Nguyệt tại Thìn` thay vì `Thân`; `II.4.2.14 L5762` in `Tý Hợi` thay vì `Tỵ Hợi`.
  - 13 cặp đánh trùng số mục trong bản số hóa (cần định danh kèm `line_start`).
- **Tổ hợp toán học bất khả thi trên engine Nam Phái (chặn trung thực `bi_chan=yes`):** `II.12.53 Hình–Tang–Đào` (`(Tang Môn - Đào Hoa) mod 12` luôn lẻ trong cả 12 năm), `II.15.2.41 Tang–Trực–Tuế`, `II.8.36 Cơ–Vũ`, `II.8.37 Tướng–Tấu`, `II.8.44 Lương–Phá`, `II.14.50 Đào–Hồng–Hoa Cái`, và các cặp không bao giờ đồng cung (`Kình–Đà`, `Khôi–Việt`, `Song Hao`, `Tang–Hổ`, `Cô–Quả`, `Hồng–Hỷ`, `Đà–Đào`). Ghi nhận thêm mã chết trong `shared/auxiliaryRules.ts` (`6.1.38`, `6.1.49`, `6.1.50`, `8.20`, `8.34`, `8.40`, `12.45`, `14.43`).

## 4. Dị bản Nam Phái (Tân Biên) vs Tử Vi Đẩu Số Toàn Thư (không hòa luật)

- Mọi quy tắc triển khai cho mạch Nam Phái đều giữ riêng nhãn nguồn Tân Biên; các điểm khác biệt trọng yếu với *Toàn Thư* được ghi tách riêng, gồm: khác hệ bảng độ sáng (Tân Biên có Bình hòa, Toàn Thư đảo độ sáng ở `Thất Sát Thìn/Tuất`, `Thiên Cơ Sửu/Mùi/Dần`), đảo chiều đánh giá ở `Lộc Tồn` cung Nô Bộc (`II.9.2.3` vs `QS L3133`) và Phụ Mẫu (`II.5.2.21` vs `QS L3273`), `Liêm–Sát` và `Kình/Hỏa/Linh` cung Thiên Di, ngoại lệ `II.10.5` Thái Dương Tý, cùng `III.2.3` ngược chiều sinh khắc ngũ hành so với `Toàn Thư L1094–1097`.

## 5. Khung quy tắc Bát Tự độc lập (*Tử Bình Chân Thuyên*, 0 trích Tân Biên)

- Đã trích xuất và đối chiếu khớp từng dòng trên `zh_bazi_zi_ping_zhen_quan.md` (686 dòng) gồm **49 quy tắc đối chiếu độc lập** (`23` Bản thân, `14` Tài–Điền gồm làm rõ Tứ Mộ/Tài Khố theo `L202–227`, `12` Theo năm/Lưu Niên theo `L312–330`), **7 quan sát hợp lệ cho 3 trụ thiếu giờ** (neo theo `ZBZQ L386` cấm đoán mò giờ sinh, kèm cảnh báo `23:00–24:00` và `Tiết Khí/Lập Xuân`), **6 trích đoạn retriever `bazi-zbzq`**, và **30 ca kiểm chứng tổng hợp** dùng trực tiếp cho Lô tích hợp Bát Tự kế tiếp.
