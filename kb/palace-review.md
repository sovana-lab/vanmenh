# Đối chiếu 12 cung ngày 14/12/2026

## Phạm vi và cách đọc

Bảng palace-evidence.csv gồm 42 dòng cho mỗi cung. Có 336 điều kiện độ sáng, 24 điều kiện vô chính diệu và 144 điều kiện song tinh. Bảng giữ lời cũ để truy vết. API tách nhãn cát hung của 504 dòng này khỏi kết luận về cả cung. TRUNG ở đây nghĩa là chỉ xác nhận vị trí, không có nghĩa tốt xấu cân bằng. Bản KB thô vẫn còn nguyên văn cũ. Không dùng trực tiếp bản thô để dựng luận giải.

Bảng sáng kiểm tra 14 chính tinh ở 12 địa chi. Cột PDF của dòng độ sáng chỉ vị trí **mục luận**, còn vị trí bảng sáng nằm ở brightness-review.csv. Với 76 dòng song tinh trong pairReadings.ts, kiểm tra cả hai sao, chi cho phép, mục, số dòng và câu tại trang PDF. Các lời giải là diễn đạt hiện đại có chọn lọc. Trùng đoạn PDF không chứng nhận lời giải thích. 68 dòng còn lại có quyết định riêng trong pair-review.json. Mỗi quyết định được gắn với mã băm điều kiện và lời cũ. Thay đổi một trong hai sẽ yêu cầu rà lại. Các dòng có nhiều vị trí PDF được liệt kê theo thứ tự xuất hiện của đoạn đối chiếu. Không suy số con, bệnh tật hay tuổi thọ từ các đoạn cổ.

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

## Quyết định về 68 dòng song tinh

| Kết quả | Số dòng | Cách dùng |
|---|---:|---|
| Theo chi | 13 | Tách Dần khỏi Thân và Mão khỏi Dậu. |
| Có điều kiện | 22 | Chỉ áp dụng phần có đủ căn cứ. Nếu thiếu can năm, sao hoặc quan hệ cần thiết, không suy thêm. |
| Loại | 20 | Bỏ lời cũ về bệnh, sinh sản, số con, đặc điểm hình thể hoặc dự báo ngoài phạm vi của đoạn sách. |
| Chưa đủ | 12 | Không khẳng định từ hai đoạn nói về từng sao riêng, hoặc tự chọn một nhóm của bảng 9.1. |
| Dị bản | 1 | ST-057. Bản PDF 04 trang 29 và 30 ghi Thìn, Dần ở mục 8.6 và 8.8. Chỉ dùng nhánh Dần. Chưa có căn cứ sửa Thìn thành Thân. |

Các quyết định trên áp dụng cho lời cũ của từng dòng. Một cặp không đạt vẫn có thể có lời giải khác nếu lá số thỏa một điều kiện độc lập. Không dùng số dòng đã đối chiếu làm số dòng được xác nhận đúng.

## Điểm nền trong API Vận Mệnh

Điểm là quy ước phần mềm. Sách không cung cấp thang 100. Chỉ lớp computeExpertPalaceScores của Nam Phái dùng hiệu chỉnh. WASM gốc, Toàn Thư và Phi Tinh giữ nguyên. Cung có tổ hợp hỗ trợ đặc biệt được so với một lần chạy đối chứng bỏ tác nhân bị trừ tại chính cung ấy. Lấy mức cao hơn để bỏ phạt sai, không tự cộng thưởng. Với cản trở rõ ràng thì dùng mức thấp hơn để tránh thưởng do chính tinh hãm. Không đưa kết quả đối chứng sang điểm của cung khác.

Các trường hợp có xung đột rõ về quan hệ gia đình hoặc cộng sự được giới hạn ở 69, ngay dưới ngưỡng Thuận Lợi 70. Đây là giới hạn biên tập có thể điều chỉnh, chưa được hiệu chuẩn bằng dữ liệu thực nghiệm. Điểm năm giữ biến động theo năm của bộ máy, tính lại từ điểm nền khi nền đổi. Không biến điểm thành xác suất dự báo.

## Ngoại lệ có kiểm thử

- Mục 7.33 ưu tiên trường hợp Điền Trạch bị cả Tuần lẫn Triệt. Tách 7.63 khi vô chính diệu. Không chuyển mô tả siêu nhiên ở 7.62 thành sự kiện.
- Mục 9.1 dùng Mệnh và Nô Bộc, tham chiếu chính tinh đối diện khi cần. Hai sao khác nhóm hoặc độ sáng không đồng nhất không đủ để tự chọn một hàng.
- Mục 10.5 có chữ Tuần lặp ở dòng 10975. Chỉ xét Tuần hoặc Kỵ tại cung, không suy chữ thứ hai là Triệt.
- Mục 15.2.36 có Tang Môn thay cho 15.2.35 khi cùng gặp Tử Vi, Tả Phụ, Hữu Bật.
- Kiểm tra thêm tests/server/pair-score.test.ts về điểm, nhãn, dữ liệu gốc và ranh giới trường phái.

## Hạn chế

Danh sách sao hiển thị theo nơi tọa thủ. Chỉ các tổ hợp đã mã hóa có diễn giải riêng. Nhóm hỗ trợ và trở ngại là gợi ý biên tập, chưa có bảng ngoại lệ đầy đủ cho mọi phụ tinh hay tổ hợp nhiều sao. Các đoạn liên quan Tuần, Triệt được diễn giải thận trọng, chưa mô phỏng mọi trường hợp đảo nghĩa theo từng mục. Điểm hiệu chỉnh chỉ dùng trong các luồng gọi hàm API nêu trên. Bản máy tính điểm độc lập và công cụ tính năm quá khứ trong WASM chưa nhận các ngoại lệ này. Các ví dụ đời sống không phải là nguyên văn hay bằng chứng dự đoán.

## Tái kiểm tra

Chạy python scripts/check-brightness.py rồi python scripts/check-palace-evidence.py với bộ PDF và bản văn ở thư mục knowledge cùng cấp dự án. Chạy bộ kiểm thử web và máy chủ, đặc biệt palace-context.test.ts, palace-guide.test.ts, tan-bien.test.ts và chart-corpus.test.ts. Đo tải riêng bằng node scripts/chart-concurrency.mjs.

## Kiểm thử cục bộ sau hiệu chỉnh

- Typecheck, build, kiểm tra dữ liệu và 10 phép thử đối chiếu đều đạt.
- 199/199 bài máy chủ đạt khi bật VERIFY_SIBLING_SOVANA=1. 316/316 bài web đạt. Kiểm tra Studio tại 360, 390, 1280, 1440 px không thấy tràn ngang, lỗi console hoặc lỗi Axe mức nghiêm trọng trong hành trình đo.
- Đối chiếu mã băm lá số TypeScript và Python theo cả hai chế độ giờ. Bài cũ so hai quy ước khác nhau, có 25 chênh lệch trong 200 mẫu. Bài mới dựng giờ dân dụng từ dữ liệu đầu vào và so cả giờ Mặt Trời thực, khớp 400/400. Phép kiểm này xác nhận cấu trúc lá số, không đánh giá nội dung dự đoán.
- 286 phản hồi đầy đủ qua localhost, P95 950,01 ms, tối đa 1.192,08 ms. Đo bằng scripts/chart-concurrency.mjs. Không suy rộng sang môi trường triển khai thực.

| Đồng thời | Số yêu cầu | P95 (ms) | Lớn nhất (ms) |
|---:|---:|---:|---:|
| 2 | 6 | 136,69 | 136,69 |
| 4 | 12 | 209,55 | 209,55 |
| 8 | 40 | 356,10 | 382,55 |
| 12 | 36 | 499,82 | 536,36 |
| 16 | 96 | 823,68 | 931,78 |
| 24 | 96 | 1.074,38 | 1.192,08 |
