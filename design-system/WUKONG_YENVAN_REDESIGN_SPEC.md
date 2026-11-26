# VẬN MỆNH v3.0 — Bản Thiết Kế "Lưu Kim Thủy Mặc & Mộc Bản Đại Việt" (ECC Design Contract)

## 1. Định hướng thẩm mỹ & Đối tượng (ECC `frontend-design-direction`)
- **Tham chiếu cốt lõi:** Ngôn ngữ thị giác **《黑神话：悟空》(*Black Myth: Wukong* — `heishenhua.com`)** và **《燕云十六声》(*Where Winds Meet* — `yysls.cn`)** bản địa hóa bằng **5 Bảo Vật Quốc Gia Đại Việt**.
- **Triết lý không gian (No-Box Diegetic Sanctuary):**
  - Xóa bỏ các hộp chữ nhật SaaS thô kệch che lấp vật thể 3D trên Sảnh Thiên Thời.
  - Thanh Hoành Phi đỉnh điện 1 dòng duy nhất (không bao giờ rớt dòng nút công cụ), tự động ẩn các nút xuất/chia sẻ khi chưa khai mở mệnh bàn (*Progressive Disclosure*).
  - Bố cục Sảnh Thiên Thời phân tầng thoáng đãng: góc trên cân xứng hai vế *Thiên Thời Đương Lệnh* và *Khâm Thiên Giám Minh Triết*, trung tâm dành trọn khoảng thở cho **Hỗn Thiên La Kinh Ngọc Lũ 3D**, chân trang là dải đại tự và phù bài khai mệnh sắc lẹm.

## 2. Hệ Thống Chữ 3 Tầng (100% Tiếng Việt Offline, Xóa Sổ Sans-Serif Công Nghệ & Font Code)
1. **`--font-brush` (`'Water Brush'`):** Đại tự bút lông thủy mặc dùng cho ấn chương, thủy ấn nền và điểm nhấn nghi lễ.
2. **`--font-display` (`'Chiron Sung HK'` — Chiêu Nguyên Tống Thể):** Minh/Tống thể nét khắc đao sắc lẹm dùng cho toàn bộ tiêu đề, tên 12 cung, nút phù bài, thanh điều hướng và mặt khắc đồng 3D.
3. **`--font-sans` / `--font-body` (`'LXGW WenKai TC'` — Hà Vụ Văn Khải):** Khải thư mềm mại, thoáng dấu Quốc ngữ (`ấ, ể, ữ, ậ`), dùng cho toàn bộ văn bản luận giải Sắc Phong, thẻ tóm tắt và hướng dẫn thực hành.
4. **Số liệu & Can Chi (`.mono`):** Dùng trực tiếp Tống thể khắc đá với `font-variant-numeric: tabular-nums lining-nums` (chỉ giữ `JetBrains Mono` cho mã băm kỹ thuật trong ngăn *Kiểm chứng Học thuật*).

## 3. Nâng Cấp 3D PBR & Ánh Sáng Vật Lý
1. **Môi trường phản xạ kim loại (`PMREMGenerator` Sanctuary Dome):** Khắc phục triệt để lỗi đồng/vàng PBR bị đen xì như nhựa khi thiếu `scene.environment`.
2. **Tạo hình lại Hỗn Thiên La Kinh & Ấn Sắc Mệnh Chi Bảo:** Nâng góc nhìn camera, mở rộng vòng Hỗn Thiên Nghi khắc vạch độ ra ngoài rìa đĩa đồng, tinh giản khối ấn lơ lửng thành bảo ấn chạm rồng thanh thoát, không che khuất ngôi sao 14 cánh Ngọc Lũ.
3. **Hạt linh khí trên nền sáng (`Hoàng Giấy`):** Thay chấm tròn nâu đục bằng hạt bụi tơ vàng nhạt trong trẻo kích thước nhỏ, tuyệt đối không gây cảm giác bụi bẩn bám màn hình.

## 4. Văn Phong "Tâm Linh Tĩnh Tại & Thực Tế Ứng Dụng"
- Giao diện dẫn dắt bằng từ ngữ trang nghiêm, cổ nhã kiểu chương hồi (*Thiên Thời Đương Lệnh, Tịnh Tâm Quán Mệnh, Khắc Niên Hiệu, Khảo Giờ Sinh Thần, Mệnh Thư Luận Giải, Vấn Quẻ Kinh Dịch*), đi kèm chỉ dẫn thực tế, rõ ràng cho công việc, tài chính, gia đạo và dưỡng sinh đời thường.
