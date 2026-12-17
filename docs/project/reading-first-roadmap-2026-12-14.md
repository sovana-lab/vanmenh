# Vận Mệnh: lấy bài luận lá số làm trung tâm

Một việc chính: nhập hồ sơ → đọc lá số Tử Vi và Bát Tự → tìm hiểu một chuyện đang vướng. Khi chưa biết giờ, vẫn đọc phần theo ngày trước; khảo giờ là tự chọn. Toàn bàn và căn cứ vẫn mở được. Cắt bớt thứ phải nhìn và chọn, không rút mỏng căn cứ.

## Các lượt theo dashboard

1. UI-16: tinh gọn thân bài mặc định. Giữ kết luận, các chủ đề, căn cứ và một đường vào Bát Tự. Bỏ dãy nút công cụ cùng ô hành động mẫu khỏi bài. Ở thẻ chủ đề, cất hai ô Nên/Tránh cứng; giữ phần luận và nguồn. Không sửa menu tổng, URL cũ, kiểu lá số, backend hay kho luật.
2. UI-17: tinh gọn điều hướng public. Bỏ quảng bá xem 100 năm, chọn ngày, 12 tháng, chia sẻ và nghe AI khỏi luồng sản phẩm chính. Giữ rõ Hồ sơ, Luận lá số, Toàn bàn và Bát Tự; không xóa xử lý cũ, MCP, dữ liệu, đường dẫn đọc sẵn.
3. UI-19: cho tra tên sao cùng độ sáng và thấy ngữ cảnh cung thật; kiểm ba sao Thiên Tướng, Thất Sát, Đẩu Quân trước khi dùng làm luận. Phân loại, độ sáng và tác dụng từng cung là các trường khác nhau; không gán nhãn thuận/xấu nếu thiếu tổ hợp và nguồn.
4. UI-18: nâng chất lượng luận công việc và tình cảm, mỗi lượt chọn một chủ đề. So sánh đúng cung/cặp sao, nguồn, điểm nâng đỡ/cản trở; nếu Tử Vi và Bát Tự đưa ra hai cách đọc, ghi rõ thay vì ép đồng thuận. Chỉ đề xuất hành động khi có lựa chọn cụ thể. Không lấy lời khuyên có sẵn để điền cho đủ.
5. QA-08: đối chứng và phản biện GPT-6.3. Kiểm hai đối chứng: cùng lá số, đổi câu hỏi → đổi căn cứ; cùng câu hỏi, đổi lá số → đổi luận hoặc nói rõ vì sao không đổi. Chạy cả hồ sơ thiếu giờ và bằng chứng mâu thuẫn. Test chức năng khác với kiểm chứng dự báo.
6. UI-20: nối Bát Tự theo từng câu hỏi, giữ hai hệ độc lập khi căn cứ khác nhau. Không dùng câu tự sinh khi chưa có nguồn hoặc tình huống cụ thể.

Bản đầu UI-16 nghiệm thu trên Chromium desktop/mobile: không thấy nút râu ria trong vùng bài đọc, vẫn mở được thẻ và nguồn, vẫn đến Bát Tự và vào khảo giờ từ kết quả theo ngày nếu muốn. Các công cụ cũ chưa bị xóa. Không login Cloudflare, không tạo DB remote, không lưu ngày giờ sinh trên D1, không push hay deploy.
