# Kiểm toán Toàn bộ Tân Biên (511 Nhánh + 108 Mục lục Thiếu), Dị bản Toàn Thư & Bát Tự Tử Bình (16/12/2026)

- **Nguồn chính Tử Vi:** *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang, bản 1956), 16.345 dòng thực tế (`LF`).
- **Đối chiếu dị bản Tử Vi:** *Tử Vi Đẩu Số Toàn Thư* (Minh bản) & *Tử Vi Đẩu Số Toàn Tập* — giữ tách bạch từng phái, **không hòa dị bản thành một luật**.
- **Nguồn độc lập Bát Tự:** *Tử Bình Chân Thuyên* (Thẩm Hiếu Chiêm, 686 dòng) kèm đối chiếu riêng *Uyên Hải Tử Bình* / *Trích Thiên Tủy* khi ghi chú ngoại lệ — **tuyệt đối không dùng Tân Biên làm căn cứ cho Bát Tự**.
- **Chính sách dữ liệu:** Không chép nguyên văn sách vào repo; giữ nguyên `III.3.2.16–18` là `thieu_nguon=yes`; khóa cứng `55/55` mục `Tật Ách (II.11)` ở `bi_chan=yes` (`supported: false`, chỉ nêu dữ kiện văn hóa).

## 1. Độ phủ 6 trạng thái cuối đợt (`84ed5be`) — Tách rõ Nhánh và Mục duy nhất

Sau khi đối chiếu đủ **511/511** nhánh tồn trong ma trận 12 cung + `III.1–III.3` (821 dòng), đối chiếu mục lục toàn sách (973 vị trí), bổ sung và rà đủ **108/108** mục thiếu thuộc nhóm luận giải (`II.16–II.22`, `III.4` → nâng ma trận lên **929 nhánh / 750 mục duy nhất**), và tích hợp + kiểm chứng 1-1 Web↔Server↔Agent↔MCP **119 quy tắc mới** (`100` cốt lõi + `5` sao lưu động `III.4` + `14` cách cục `II.19`):

### A. Trên ma trận 12 cung + `III.1–III.3` gốc (`821 nhánh | 642 mục duy nhất`)

| Trạng thái | Mốc bàn giao (`1ff941b`) | Sau đợt đêm (`84ed5be`) |
| --- | ---: | ---: |
| `da_lap_chi_muc` | 818 nhánh \| 639 mục | **818 nhánh \| 639 mục** |
| Chỉ lập chỉ mục chưa rà | 511 nhánh | **0 nhánh \| 0 mục** |
| `doi_chieu` | 256 nhánh \| 142 mục | **818 nhánh \| 639 mục** |
| `tich_hop` | 164 nhánh \| 77 mục | **237 nhánh \| 132 mục** |
| `kiem_thu` (WASM+DOM+MCP) | 119 nhánh \| 65 mục | **192 nhánh \| 125 mục** |
| `bi_chan` (`tich_hop=no, kiem_thu=no`) | 91 nhánh \| 86 mục | **330 nhánh \| 323 mục** |
| `thieu_nguon` (`III.3.2.16–18`) | 3 nhánh \| 3 mục | **3 nhánh \| 3 mục** |

Phân hoạch rời gốc (821): `0 (chỉ lập chỉ mục) + 251 (đối chiếu chưa tích hợp) + 45 (tích hợp chưa WASM+DOM) + 192 (đã kiểm WASM+DOM) + 330 (bị chặn) + 3 (thiếu nguồn) = 821`.

### B. Trên ma trận mở rộng đầy đủ gồm 108 mục mục lục mới phát hiện (`929 nhánh | 750 mục duy nhất`)

| Trạng thái | Số nhánh (trên 929) | Số mục duy nhất (trên 750) |
| --- | ---: | ---: |
| `da_lap_chi_muc` | **926** | **747** |
| Chỉ lập chỉ mục chưa rà | **0** | **0** |
| `doi_chieu` | **926** | **747** |
| `tich_hop` | **254** | **149** |
| `kiem_thu` (WASM+DOM+MCP) | **209** | **142** |
| `bi_chan` (`100% tich_hop=no, kiem_thu=no`) | **379** | **372** |
| `thieu_nguon` (`III.3.2.16–18`) | **3** | **3** |

Phân hoạch rời đầy đủ (929): `0 + 293 + 45 + 209 + 379 + 3 = 929`. Bảng điều kiện `tan-bien-condition-batches-2026-12-15.csv`: **232 dòng** (`231` định vị/rà, `217` đưa lên bài đọc, `215` kiểm WASM+DOM, `14` bị chặn, `1` thiếu nguồn).

### C. Bảng phân bổ theo từng cung và chương (`929 nhánh | 750 mục duy nhất`)

| Cung / Phần | Nhánh | Mục duy nhất | Đối chiếu | Tích hợp | Kiểm WASM+DOM | Bị chặn | Thiếu nguồn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mệnh (`II.4`) | 38 | 30 | 38 | 20 | 20 | 11 | 0 |
| Phụ Mẫu (`II.5`) | 47 | 37 | 47 | 0 | 0 | 7 | 0 |
| Phúc Đức (`II.6`) | 83 | 66 | 83 | 26 | 21 | 36 | 0 |
| Điền Trạch (`II.7`) | 79 | 62 | 79 | 28 | 16 | 33 | 0 |
| Quan Lộc (`II.8`) | 93 | 46 | 93 | 58 | 50 | 14 | 0 |
| Nô Bộc (`II.9`) | 19 | 18 | 19 | 0 | 0 | 11 | 0 |
| Thiên Di (`II.10`) | 46 | 36 | 46 | 0 | 0 | 11 | 0 |
| Tật Ách (`II.11`) | 55 | 53 | 55 | 0 | 0 | 55 | 0 |
| Tài Bạch (`II.12`) | 72 | 56 | 72 | 32 | 19 | 20 | 0 |
| Tử Tức (`II.13`) | 73 | 70 | 73 | 0 | 0 | 40 | 0 |
| Phu Thê (`II.14`) | 89 | 54 | 89 | 46 | 39 | 37 | 0 |
| Huynh Đệ (`II.15`) | 59 | 50 | 59 | 0 | 0 | 24 | 0 |
| Theo năm (`III.1–III.3`) | 68 | 64 | 65 | 27 | 27 | 31 | 3 |
| Theo năm · Sao lưu động (`III.4`) | 5 | 5 | 5 | 3 | 3 | 1 | 0 |
| Phân cục (`II.19`) | 55 | 55 | 55 | 14 | 14 | 19 | 0 |
| Phụ luận Mùa/Giờ sinh (`II.16`) | 6 | 6 | 6 | 0 | 0 | 1 | 0 |
| Phụ luận Mệnh–Thân (`II.17`) | 5 | 5 | 5 | 0 | 0 | 4 | 0 |
| Phụ luận Tử Tức (`II.18`) | 3 | 3 | 3 | 0 | 0 | 2 | 0 |
| Hạng người & Nghề nghiệp (`II.20`) | 16 | 16 | 16 | 0 | 0 | 9 | 0 |
| Luận số Tiểu nhi (`II.21`) | 10 | 10 | 10 | 0 | 0 | 8 | 0 |
| Phụ luận Bản Mệnh Ngũ Hành (`II.22`) | 8 | 8 | 8 | 0 | 0 | 5 | 0 |
| **Tổng cộng** | **929** | **750** | **926** | **254** | **209** | **379** | **3** |

## 2. Kiểm kê Mục lục toàn sách (973 vị trí) vs Ma trận

Chi tiết từng dòng nằm tại [tan-bien-toc-missing-2026-12-16.csv](tan-bien-toc-missing-2026-12-16.csv):
- **Đã có trong 12 cung + `III.1–III.3`:** `651/651` tiêu đề có văn bản.
- **Nhóm (a) mới phát hiện & đã đối chiếu toàn bộ (`108` locator):** `III.4` (5 — đã tích hợp 3 mục sạch / 5 quy tắc sao lưu động), `II.19` Phân cục (55 — đã tích hợp 14 cách cục chuẩn mực), `II.16` (6), `II.17` (5), `II.18` (3), `II.20` (16), `II.21` (10), `II.22` (8).
- **Nhóm (b) Nền tảng / Lập thành / Từ điển sao / Ngoài phạm vi (`211` locator + 2 mục đầu sách):** `I.1–I.11` (84), `II.1–II.3` (111), `II.23` (4), `III.5` tử vong/đám tang (7 — chặn vĩnh viễn), `III.6` 4 lá số mẫu (5), mục lục đầu sách in lặp x2 và bỏ sót `II.15`, `II.23`.
- **Nhóm (c) Khuyết bản scan in gốc (`3` locator):** `III.3.2.16–18`.

## 3. Lỗi in, tổ hợp toán học bất khả thi, dị bản Toàn Thư & Bát Tự Tử Bình

- **Tật Ách (`II.11` — 55/55 chặn tuyệt đối):** Xác nhận 3 mục mang nội dung tự sát (`II.11.2.1`, `11.2.13`, `11.2.18`), bệnh nặng/ung thư/sản khoa/bạo lực, lời trấn an y tế sai lệch (`II.11.1.1–10`) và lỗi in copy-paste `II.11.2.42 Thiên Khôi` chép nguyên văn từ `11.2.9 Thiên Tướng`.
- **Lỗi in & tổ hợp toán học bất khả thi đã chứng minh (`bi_chan=yes`):** `II.7.7` Phủ đơn thủ Dần/Thân; `II.6.1.7` Phủ+Tướng đồng cung; `II.6.1.10/12` & `II.10.12` chép nhầm Thái Dương; `III.3.2.23` in `Thiên Khốc` thay `Thiên Khôi`; `III.3.2.12` in `Tý` thay `Tỵ`; `II.12.53` Hình–Tang–Đào (`(Tang Môn - Đào Hoa) mod 12` luôn lẻ); `II.15.2.41` Tang–Trực–Tuế; `II.19.1.1`/`19.1.6`/`19.2.14`/`19.2.15`/`19.2.18` (0/12 bất khả thi); cùng các cặp không đồng cung (`Kình–Đà`, `Khôi–Việt`, `Song Hao`, `Tang–Hổ`, `Cô–Quả`, `Hồng–Hỷ`, `Đà–Đào`, `Cơ–Vũ`, `Tướng–Tấu`, `Lương–Phá`, `Đào–Hồng–Cái`). Ghi nhận thêm mã chết ở `shared/auxiliaryRules.ts` (`6.1.38`, `6.1.49`, `6.1.50`, `8.20`, `8.34`, `8.40`, `12.45`, `14.43`).
- **Dị bản Nam Phái (Tân Biên) vs *Tử Vi Đẩu Số Toàn Thư* (tách bạch, không hòa luật):** khác hệ độ sáng (`Thất Sát Thìn/Tuất`, `Thiên Cơ Sửu/Mùi/Dần`), đảo chiều `Lộc Tồn` Nô Bộc (`II.9.2.3` vs `QS L3133`) & Phụ Mẫu (`II.5.2.21` vs `QS L3273`), `Liêm–Sát`/`Kình/Hỏa/Linh` Thiên Di, `III.2.3` ngược chiều ngũ hành, `II.19.2.1` & `II.19.2.27` (Tân Biên sửa thế 0/12 bất khả thi của Toàn Thư).
- **Bát Tự độc lập (*Tử Bình Chân Thuyên*, 0 trích Tân Biên):** đã tích hợp đầy đủ **49 quy tắc đối chiếu độc lập** (`23` Bản thân, `14` Tài–Điền gồm phép Tứ Mộ/Tài Khố `L202–227`, `12` Theo năm `L312–330`), **7 quan sát hợp lệ 3 trụ thiếu giờ** kèm 3 giới hạn (`ZBZQ L386`, `23:00–24:00` Dạ Tý `DTS L2433–2435`, `12 Tiết Khí/Lập Xuân`), và **6 trích đoạn retriever `bazi-zbzq`** dùng chung Web↔Server↔Agent↔MCP (`84ed5be`).
