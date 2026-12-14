# CORE-05 · Bỏ qua không tính lượt

Thiết kế: giữ luồng đọc trước của UI-15. Trong công cụ tự chọn, cho thêm mốc nhớ rõ ngay từ đầu và bỏ qua câu bất kỳ. Danh sách ID đã bỏ chỉ đi vào việc chọn câu kế tiếp, không biến thành đáp án. Dùng bộ chấm và ngưỡng khóa đang có; không rebuild WASM. Không biến điểm nội bộ thành xác suất đúng giờ. Bản này không bắt xem A/B khi không biết giờ.

Kiểm thử: test hợp đồng API đỏ trước (RB-2540-01 lặp lại khi gửi ID bỏ qua); thêm test điểm, lượt, mốc ở 0 đáp án, luồng hết câu và ca mâu thuẫn. Kiểm từ form thật qua endpoint tại localhost.

## Kết quả local

- Hai lần bỏ liên tiếp chuyển sang hai câu khác nhau; giữ nguyên cả 12 trọng số, độ tin cậy, lịch sử, vết căn cứ, số câu đã trả lời và giới hạn. Mốc chuyển nhà 2021 đi vào bộ chấm với 0 đáp án và đổi phân phối.
- Ngân hàng giả lập chỉ có một câu với ma trận phẳng: bộ chọn cũ vẫn trả câu, bộ chọn mới trả phần đọc chung và không khóa giờ. Các câu thuộc nhóm ngoại hình/bệnh sử không hiện mặc định; mốc sức khỏe vẫn có thể được người dùng tự chọn nếu muốn. Mốc nhớ được hiện trước đáp án trong luồng tự chọn.
- 10/10 ở cụm hợp đồng API + đa tầng (gồm ca mâu thuẫn và ca nhớ khoảng giờ), 9/9 ở wizard; typecheck, build và Playwright desktop/mobile đạt. Chromium đã gửi một yêu cầu bỏ qua với mảng đáp án rỗng, giữ Câu 1, nhập mốc ở 0 đáp án và kiểm tra có thể quay lại phần đọc chung mà không khóa giờ.
- Nội dung khảo vẫn là gợi ý theo mô hình, không chứng minh tìm đúng giờ sinh; chưa có thử nghiệm người dùng thật. Không đổi bảng trọng số, nguồn, API chấm bên trong Sovana hoặc hiện trạng phát hành.
