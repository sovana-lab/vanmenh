# UI-15 · Đọc trước khi không biết giờ sinh

Phản hồi thực tế: hỏi lại buổi sinh không giúp người không nhớ giờ; chân dung A/B khó đọc và khó chọn. Review Astra ngày 14/12: đổi năm chuyển nhà làm đổi thứ hạng trong một hồ sơ thử, không chứng minh xác định đúng giờ. Không thêm câu hỏi mới.

## Phạm vi đã triển khai

- [x] Test đỏ: nhập ngày hợp lệ, chuyển sang UNKNOWN, mở bài đọc mà không gọi bước khảo.
- [x] Cho CTA UNKNOWN đi thẳng vào đường đọc theo ngày có sẵn. Giữ luồng chính xác / khoảng giờ và cho tự mở khảo giờ từ kết quả.
- [x] Chạy browser qua kết quả theo ngày, kiểm không có yêu cầu khảo trước khi chọn và không hiện thẻ phụ thuộc giờ. Ghi kết quả và cập nhật dashboard.
- [x] Không sửa API, WASM, bộ chấm, câu hỏi. Phần bỏ qua thật của CORE-05 còn mở. Không push/deploy.

## Bằng chứng

- Test trình nhập ngày đỏ trên hành vi cũ: CTA bắt đầu khảo vẫn xuất hiện ở UNKNOWN. Sau thay đổi, 4/4 test trong lunar-rectification.test.tsx đạt; CTA khoảng giờ vẫn mở khảo.
- Build và kiểm bundle đạt (entry 250.110 B). Playwright --rectification-only đạt trên 1440×900 và 375×812: thấy đủ ba mục năm / tháng / ngày, không có câu hỏi hoặc request tới /api/rectification trước khi chọn; nút “Thử tìm giờ sinh” vẫn mở bảng hỏi; kết quả thiếu bằng chứng không khóa giờ khi quay lại phần đọc. Các lần thử dùng dữ liệu giả.
- Không đổi bộ chấm, dữ liệu/nguồn, A/B hoặc API. Chỉ tách bước khảo khỏi đường đọc mặc định cho UNKNOWN; chế độ đọc theo ngày có sẵn không phải bài luận đủ 12 cung.

## Chưa đo ngoài local

Chưa thử với người dùng thật hoặc phát hành. Nếu thử với 12 người, hỏi họ hiểu phần nào chưa xem được; ghi thời gian tới đoạn đọc đầu tiên, họ có đọc tiếp không và có thấy phải đoán không. Mẫu nhỏ dùng để tìm điểm vướng, không kết luận tỷ lệ giữ chân.
