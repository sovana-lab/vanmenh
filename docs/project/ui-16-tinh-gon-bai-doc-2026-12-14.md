# UI-16 · Tinh gọn bài đọc mặc định

Thân bài giữ kết luận và các điểm chính, bốn thẻ chủ đề, phần căn cứ có thể mở và một nút “Đọc Bát Tự”. Cất đoạn hành động mẫu và cả hai hộp Nên/Tránh khỏi thẻ; không đụng nội dung luận, sao, điểm hoặc nguồn. Nút phản hồi chuyển vào Chi tiết thay vì cạnh lối đọc tiếp. Phần theo ngày vẫn giữ lối tùy chọn tìm giờ sinh.

Chỉ bỏ lối tắt công cụ khỏi thân bài. Menu Studio và các đường đọc cũ vẫn còn trong UI-16; rút gọn chúng là UI-17. Không sửa API, MCP, bộ máy luận, dữ liệu hay tài khoản Cloudflare. Không push/deploy.

## Kiểm thử

- Hai assertion đỏ trước khi đổi: ô “Thử hôm nay” còn xuất hiện. Sau sửa, 14/14 test bài đọc đạt; mở thẻ/nguồn được, giữ Bát Tự, không còn các nút phụ và ô Nên/Tránh trong bài.
- Build, Playwright/Axe qua bốn viewport; giữ đường đọc theo ngày và kiểm lại Xem theo năm qua menu cũ. Mở bảng Tứ Trụ từ nút Đọc Bát Tự trên desktop và mobile.
