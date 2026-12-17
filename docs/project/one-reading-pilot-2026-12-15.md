# Pilot: một luồng luận giải

Commit sản phẩm `8b0a70a` từ `9a775cf`. Đây là lát cắt giao diện liên quan UI-20, không hoàn thành đối chiếu Tử Vi và Bát Tự của UI-20.

Trước tại 4180 (chỉ đọc), hai hồ sơ tổng hợp đều có cùng một câu ở ô Sự nghiệp và lặp lại đầu hộp thoại: “Công việc có thể thuận khi cần đảm nhiệm nhiều mặt.” (24/1/1995 08:00), và “Thế mạnh nghề nghiệp nghiêng về kỹ thuật hoặc mỹ thuật.” (15/5/1995 20:00). Sau, trên preview riêng, mỗi câu xuất hiện một lần trong mục Sự nghiệp, ngay trước đoạn giải thích và nút “Xem cơ sở Tử Vi”. Đã kiểm tra hai hồ sơ ở 1440×900 và 390×844.

Hồ sơ tổng hợp 20/5/1990 không có giờ vẫn thấy “Bạn có thể đọc gì từ ngày sinh?”, ba mốc và giới hạn chưa hiển thị 12 cung; khảo giờ vẫn tùy chọn, không gọi API khảo giờ trước khi chọn. Hai kích thước không tràn ngang trong kiểm tra này.

Kiểm thử đỏ: 2 lỗi dự kiến (nút chủ đề và nhãn cũ); xanh: 14/14 kiểm thử đích. `pnpm run project:verify L1 ui` và `L2 ui` đạt sau commit; L2 gồm 24 kiểm thử mục tiêu, 44 liên quan, xác thực KB và typecheck. `pnpm run build`, kiểm tra bundle và `node apps/web/tests/e2e/one-reading-pilot.e2e.mjs` đạt.

Giới hạn: đây là tái bố trí nội dung hiện hữu, chưa rà toàn bộ trùng ý hoặc chất lượng tất cả luận điểm, chưa mở rộng nguồn hay hoàn tất UI-20. Không khẳng định Axe bốn kích thước, thiết bị thật hay cổng phát hành đã đạt trong lát cắt này.
