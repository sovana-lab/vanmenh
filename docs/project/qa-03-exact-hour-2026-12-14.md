# QA-03 · Ca giờ chính xác và ngăn cung hiện hành (2026-12-14)

Đã chuyển bài E2E sang Đọc Dễ Hiểu sau khi nhập giờ chính xác; chờ lưới Toàn bàn và ngăn cung tương ứng trên desktop/mobile thay vì tab Bắt Mạch cũ. Ca Vô Chính Diệu xác nhận lớp học thuật đóng mặc định, mở để kiểm tra Thiên Cơ, Thiên Lương và dấu Tuần/Triệt. Kiểm tra đường nối theo neo trong Thiên Bàn và năm đường hiện hành, gồm Nhị Hợp và Xung Chiếu. Không sửa mã ứng dụng và không tắt tiêu chí kích thước.

Trên checkout sạch `a11d03a`, `pnpm run test:e2e` đạt API/header, bundle, khảo giờ desktop và ca giờ chính xác với ngăn Vô Chính Diệu. Sau đó exit 1: vòng đo ở 1440×900 phát hiện **11** điều khiển của Toàn bàn nhỏ hơn 44×44 px. Thanh lá số có các mục trường phái, năm trước/năm/năm sau, Đại Vận, 105 sao, sửa hồ sơ, Poster, chia sẻ, tùy chỉnh; phần thu gọn 10 Đại Vận cũng nhỏ. Chiều cao đo được 20,9–32 px, nút đổi năm rộng 26 px. Đây là điều khiển trong Toàn bàn, khác sáu nút thanh Studio đã sửa ở UI-03.

`project:verify L2 qa` trên `a11d03a` đạt kiểm tra dữ liệu, runner, hợp đồng E2E/bundle và hồi quy API/MCP/Worker. L1 QA đạt ở mốc trước `ced909d`. Dừng toàn bộ E2E tại lần không đạt kích thước; các ca phía sau chưa xác nhận. Ghi `UI-04` để chỉnh kích thước thay vì nới test. Không push, không deploy.
