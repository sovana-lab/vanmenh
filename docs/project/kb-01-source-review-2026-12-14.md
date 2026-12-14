# KB-01 · Đọc ngữ cảnh 10 trích đoạn giữ lại (2026-12-14)

Đối chiếu chỉ đọc tại `24b78a7`: brief và mẩu nguồn từ `project:batch KB-01` / `project:evidence KB-01`, đọc thêm các đoạn liền kề trong thư mục `knowledge` và so với catalog hiệu lực cùng cờ máy. Mã dòng theo bản text địa phương: TS = `zh_liuyao_zeng_shan_bu_yi.md` (Tăng San Bốc Dịch), MH = `zh_iching_mei_hua_yi_shu.md` (Mai Hoa Dịch Số). Các đoạn trích giữ lại khớp theo [sàng lọc chữ](../../kb/liuyao-quote-screen.csv); khớp chữ không xác nhận phần dịch, phạm vi áp dụng hay kết luận.

| ID | Chỉ dẫn | Kết luận và việc cần làm |
|---|---|---|
| VM-LY-038 | TS 437, 441, 447, 675 | Cờ Hóa Tiến khớp bảy cặp chi của hào động và hào biến, không đo việc đang tăng quy mô. Hình ảnh cây cối mùa xuân minh họa hướng tiến. Cùng là Dụng Thần chưa đủ để gọi “rất thuận”; còn hỷ/kỵ, vượng/suy, không/phá và trường hợp phải đợi. |
| VM-LY-039 | TS 437, 445, 449, 530, 675 | Bảy cặp Hóa Thoái khớp. Không thể nói yếu tố đang giảm ngay; sách mô tả cả trường hợp được thời hoặc được sinh phù, hỏi gần thì chưa thoái. Giữ ý có thể thuận khi Kỵ thoái, có điều kiện. |
| VM-LY-040 | TS 315–324, 333, 344–350 | Giữ phạm vi hiện tại: cờ Phi sinh Phục chỉ nói tương sinh theo hành; chưa chọn Dụng theo việc hỏi và chưa đủ để kết luận có cơ hội. Ví dụ trong sách chọn Dụng trước rồi mới xét Phục và ngoại lệ. |
| VM-LY-042 | TS 344, 346, 350 | Giữ phạm vi hiện tại: cờ chỉ nhận Tuần Không hoặc Nguyệt Phá của Phi cùng vị trí với Phục. Nguồn nói rộng hơn và có trường hợp Phục không xuất; không biến cờ thành lời hứa hay thời điểm. |
| VM-LY-043 | TS 5226–5228 | Tĩnh, được xếp Vượng/Tướng và bị Nhật xung phù hợp định nghĩa; tác dụng vẫn có hỷ/kỵ. Nên ghi rõ cờ này xếp Vượng/Tướng theo hành tháng (đồng hành hoặc được tháng sinh), không phải toàn bộ phép xét sinh phù/Ám Động. |
| VM-LY-048 | MH 1183, 1185, 1187 | Lời chính đã tách Hào Ứng sinh Hào Thế khỏi quái Dụng sinh Thể. Trong “Nghĩa sát chữ”, chỉ giữ ý có thêm lợi; chữ “đối tác” là diễn giải. |
| VM-LY-049 | MH 1183, 1185, 1187 | Lời chính đúng phạm vi quan hệ hào. “Nghĩa sát chữ” chỉ cần nói sách xem Thể khắc Dụng là thuận; đoạn không nói làm chủ tình thế hoặc việc khó nhưng làm được. |
| VM-LY-050 | MH 1185–1187 | Sách nói Thể sinh Dụng là tiết khí và có điều đáng lo về hao tổn, không lượng hóa chi phí cao hơn lợi ích. Cần thu hẹp bản dịch sát chữ. |
| VM-LY-051 | MH 1183, 1185, 1187 | Đoạn chỉ nói Dụng khắc Thể là bất lợi; không nêu sức ép từ bên ngoài hay khuyên phòng thủ. Giữ riêng phần lời luận theo hào và phần dịch theo quái. |
| VM-LY-052 | MH 1183, 1185, 1187 | Tỷ hòa được sách xem là thuận, không phải bảo đảm kết quả hay hai bên sẽ đồng ý. Bản dịch sát chữ cần giữ attribution cho sách; xét thêm Hỗ, Biến và quái khí khi diễn giải Mai Hoa. |

**Tổng:** 10/10 mục đã đọc; 2 mục giữ nguyên phạm vi hiện tại, 1 mục cần làm rõ cờ máy, 2 lời luận và 5 bản dịch sát chữ cần biên tập. Năm lời luận Mai Hoa hiện đã nêu giới hạn đúng, nhưng `literalMeaningVi` vẫn hiển thị dưới nhãn **Nghĩa sát chữ** ở `ScholarlyXRayDrawer.tsx`. Không sửa catalog, bản dịch, engine hay UI trong lượt chỉ đọc này; không áp kết luận ra ngoài 10 ID. Bước tiếp theo nếu có phiên biên tập: thu hẹp đúng các trường trong bảng, giữ đoạn Hán đã khớp, kiểm tra bản API hiệu lực và giao diện học thuật rồi mới đóng KB-01.

## Chốt biên tập

Ở `ea03878`, đã sửa đúng tám mục trong bảng: thu hẹp hai lời Tiến/Thoái, nói rõ cờ Ám Động xếp vượng/tướng theo tháng và sửa năm bản dịch sát chữ Mai Hoa. Hai mục Phi–Phục giữ nguyên. Bản JSON biên dịch thay đổi đúng 8/1.863 mục; không đổi điều kiện, chữ Hán, âm đọc, nhãn hay cát/hung. L1/L2 KB đạt trên cây sạch, gồm kiểm tra văn bản mà API dùng; 10/10 trích đoạn vẫn khớp tại dòng dẫn, 172/172 mục kiểm kê hiệu lực khớp. Không thay engine/hiển thị trong lượt biên tập.
