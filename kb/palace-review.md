# Đối chiếu 12 cung ngày 14/12/2026

## Phạm vi và cách đọc

Bảng palace-evidence.csv gồm 42 dòng cho mỗi cung. Có 336 điều kiện độ sáng, 24 điều kiện vô chính diệu và 144 điều kiện song tinh. Bảng giữ lời cũ để truy vết. API tách nhãn cát hung của 504 dòng này khỏi kết luận về cả cung. TRUNG ở đây nghĩa là chỉ xác nhận vị trí, không có nghĩa tốt xấu cân bằng. Bản KB thô vẫn còn nguyên văn cũ. Không dùng trực tiếp bản thô để dựng luận giải.

Bảng sáng kiểm tra 14 chính tinh ở 12 địa chi. Cột PDF của dòng độ sáng chỉ vị trí **mục luận**, còn vị trí bảng sáng nằm ở brightness-review.csv. Với 76 dòng song tinh trong pairReadings.ts, kiểm tra cả hai sao, chi cho phép, mục, số dòng và câu tại trang PDF. Các lời giải là diễn đạt hiện đại có chọn lọc. Trùng đoạn PDF không chứng nhận lời giải thích. Các dòng song tinh còn lại có thể có nhánh riêng trong palaceContext.ts hoặc chỉ được xác nhận vị trí. Không suy số con, bệnh tật hay tuổi thọ từ các đoạn cổ.

## Những khác biệt cần giữ

| Cung | Điều kiện đã tách | Đối chiếu phần II |
|---|---|---|
| Mệnh | Nhật Nguyệt cùng sáng hợp chiếu Mệnh trống khác với một sao ở đối cung. Cự Nhật Lộc cần xét cả Quyền và Phượng. | 4.2.5, 4.2.10 |
| Phụ Mẫu | Khả năng hỗ trợ vật chất khác với hợp tính giữa hai thế hệ. | 5.2.10, 5.2.13, 5.2.15 |
| Phúc Đức | Vũ Tham ở Sửu Mùi có Hỏa hoặc Linh khác với Cự Kỵ. Vô chính diệu có điều kiện riêng. | 6.1.45–46, 6.1.61 |
| Điền Trạch | Cơ Cự tại Mão và Dậu khác nhau. Tách trường hợp Tuần và Triệt cùng án ngữ. | 7.9, 7.32–33 |
| Quan Lộc | Đồng Âm Kình tại Ngọ khác Kình Lực. Có thành tích chưa chắc giữ được vị trí. | 8.25, 8.32, 8.14 |
| Nô Bộc | Tả Hữu Không Kiếp đồng cung khác sao chiếu. Vẫn cần xét Mệnh. | 9.1, 9.2.12 |
| Thiên Di | Uy tín bên ngoài và trở ngại khi đi xa có thể đồng thời xuất hiện. | 10.13, 10.14 |
| Tật Ách | Tách chủ đề cổ khỏi kết luận y khoa. Không hứa miễn bệnh khi có Tuần, Triệt. | 11.1.10, 11.2.11 |
| Tài Bạch | Phân biệt thu và giữ tiền. Hóa Kỵ tại Nhật Nguyệt đồng cung là ngoại lệ cục bộ. | 12.5, 12.13, 12.16 |
| Tử Tức | Tập trung vào cách hai thế hệ ứng xử, bỏ khẳng định về số lượng con. | 13.3.13–14, 13.3.45 |
| Phu Thê | Cự Môn đơn thủ tại Tý, Ngọ, Hợi có thể đẹp đôi nhưng bất hòa. Vũ Phủ cần tách tiền bạc khỏi hòa khí. | 14.10, 14.4 |
| Huynh Đệ | Tách thành tựu từng người khỏi sự hòa thuận. | 15.2.10, 15.2.13–15 |

## Hạn chế

Danh sách sao hiển thị theo nơi tọa thủ. Chỉ các tổ hợp đã mã hóa có diễn giải riêng. Nhóm hỗ trợ và trở ngại là gợi ý biên tập, chưa có bảng ngoại lệ đầy đủ cho mọi phụ tinh hay tổ hợp nhiều sao. Các đoạn liên quan Tuần, Triệt được diễn giải thận trọng, chưa mô phỏng mọi trường hợp đảo nghĩa theo từng mục. Điểm số nền và các trường phái khác vẫn là hệ riêng. Các ví dụ đời sống không phải là nguyên văn hay bằng chứng dự đoán.

## Tái kiểm tra

Chạy python scripts/check-brightness.py rồi python scripts/check-palace-evidence.py với bộ PDF và bản văn ở thư mục knowledge cùng cấp dự án. Chạy bộ kiểm thử web và máy chủ, đặc biệt palace-context.test.ts, palace-guide.test.ts, tan-bien.test.ts và chart-corpus.test.ts. Đo tải riêng bằng node scripts/chart-concurrency.mjs.
