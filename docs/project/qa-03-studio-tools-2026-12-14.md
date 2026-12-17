# QA-03 và UI-05 · Công cụ Studio, cỡ chữ và cổng font Hán

`54e425f` cập nhật lối vào Đọc 6 Chương Sâu, Hỏi Chuyên Gia, gieo quẻ, chia sẻ, Poster và điều hướng thẻ cung theo Studio hiện hành. Đã chạy tới Đọc 6 Chương Sâu; phép đo cũ yêu cầu ít nhất 16 px ở cỡ mặc định, trong khi `.vm-reading-prose` đang 15,68 px. `623a8ff` đưa prose tập trung lên 17 px, không tăng cỡ trong ngăn chia đôi hoặc thay đổi chế độ cỡ chữ của người xem.

Ở cây sạch `623a8ff`, build, audit 4 viewport và `project:verify L2 ui` đạt. E2E qua khảo giờ, Toàn bàn, Vô Chính Diệu và cỡ chữ 17 px, rồi dừng khi mở X-Ray vì font Chiron được khai báo nhưng không tải được ký tự 易. CSS lazy hiện chỉ đăng ký các dải Latin, Latin mở rộng và tiếng Việt; kiểu chữ CJK trong gói cài đặt không được dùng. Các ca phía sau chưa xác nhận. `UI-06` giữ nguyên yêu cầu lazy-load và tiêu chí font thay vì nới test. Không push/deploy.
