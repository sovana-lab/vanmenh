# UI-14 · Thứ hạng và tháng hiện tại

Dùng danh sách tháng nổi bật/cần giữ nhịp từ API, so điểm và thứ tự tháng để xử lý hòa; không duyệt nhãn Đỉnh đầu tiên. Dùng ngày hiện hành tại UTC+7 để hỏi lịch âm Việt Nam; chỉ hiện nhãn tháng hiện tại khi năm đang đọc khớp cả năm dương lịch hiện hành và năm âm kết quả. Không thay điểm API hay kéo công cụ khác vào. Chứng minh bằng hồ sơ giả ngày 14/12/2026, các mốc năm và thứ tự mảng đảo.

## Bằng chứng local

- Đỏ trước: T1 được hiển thị dù T3 có 89 điểm và T1 chỉ có 84. Xanh sau, kể cả đảo cả thứ hạng lẫn sóng tháng: T3 hiện là tháng sáng nhất.
- 16/16 test cụm Xem theo năm / Expert UI. Mốc 18:00 UTC ngày 13/12 đọc thành ngày 14/12 ở Việt Nam. Browser mobile đi qua API lịch thật tại local, thấy tháng 11 âm ở 2026 và không thấy nhãn ở 2027. Không lấy tháng dương làm dự phòng nếu chuyển lịch không thành công.
- Build và Playwright/Axe 4 viewport đạt. Với tháng hiện tại trùng tháng nổi bật, cùng một thẻ hiện cả nhãn vai trò lẫn nhãn hiện tại; không nhân bản nội dung.
