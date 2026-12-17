# UI-08 · Vùng bấm và tên truy cập của thuật ngữ Hỏi Chuyên Gia (2026-12-14)

- `9c2d793`: giữ tra từ ngay trong đoạn, dùng hộp inline tối thiểu 44 × 44 CSS px ở riêng ngăn trả lời; không dùng hit box chồng nhau. Chấp nhận tăng chiều cao dòng chứa nút, giữ các màn hình dùng chung `GlossaryText` như cũ.
- `bfd543a`: tên truy cập dùng đúng chữ đang hiển thị (kể cả tên thay thế), khắc phục Axe `label-content-name-mismatch` khi tên mục từ chuẩn khác tên trong đoạn.
- Build ứng viên, L2 UI trên cây sạch, và Axe bốn viewport đạt. E2E desktop qua trang đáp án (cổng 44 px và Axe), bấm nút mở định nghĩa rồi đóng bằng Escape. Lần chạy đầy đủ còn dừng ở luồng Gieo Quẻ sau phần này; đây không phải E2E toàn bộ đạt.
