# UI-04 · Vùng bấm trên Toàn bàn

Commit ứng viên `c18a5be`: chỉnh đúng 10 điều khiển thanh lá số và nút thu gọn 10 Đại Vận lên ít nhất 44×44 px. Không hạ tiêu chí E2E. Kiểm tra trực tiếp nút và ô chọn ở 1440×900 và 1280×800; audit Studio cả bốn viewport không lỗi Axe nghiêm trọng, tràn ngang hay lỗi console. Đáy CTA landing vẫn 884,3 px tại 1440×900. Build, bundle (249.937 B) và `project:verify L2 ui` đạt trên cây sạch.

`pnpm run test:e2e` qua API/header, bundle, ca khảo giờ, ngăn Vô Chính Diệu và các phép đo đã chặn ở `a11d03a`. Sau đó còn dừng vì chờ `nav.vm-expert-tabs` → Tổng Quan để mở Chuyên Gia; tab này đã được thay bởi “Đọc 6 Chương Sâu” trong Studio. Phần E2E sau đó chưa xác nhận. Không push/deploy.
