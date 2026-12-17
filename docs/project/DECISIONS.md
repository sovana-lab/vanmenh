# Quyết định đang áp dụng

- **Một bảng việc:** `TASKS.csv` ghi trạng thái do người làm đối chiếu; `CHECKS.csv` lưu kiểm thử đã ghi nhận theo commit. Dashboard chỉ đọc. Không tự đánh dấu hoàn thành từ việc trình biên dịch chạy xanh. Mục `done` cần căn cứ, commit và kiểm tra đạt trên commit chứa thay đổi.
- **Live trên loopback:** `project:live` chỉ phục vụ `127.0.0.1`. Tab hiển thị đọc lại khoảng 2 giây một lần, không tải lại trang, không đọc chat hay gọi AI. Giữ bản dữ liệu xác nhận gần nhất và báo lỗi nếu checkout đang cập nhật hoặc máy chủ không còn chạy. Không cài dịch vụ khởi động cùng Windows.
- **Tách kiểm kê và kết luận:** số quy tắc, số câu chưa sửa và số đoạn khớp chữ không xác nhận tính đúng của lời luận. Nhóm 50 ID là đợt ưu tiên có căn cứ, không phải toàn bộ kho cần rà.
- **Worktree và phạm vi:** mỗi session tiếp nhận một ID. Nếu cùng lúc có chỉnh sửa, dùng worktree riêng theo nhánh; ghi chủ sở hữu vào cột ghi chú khi đưa task sang `doing`. Không cho hai task kiến thức đang mở trùng ID; không dùng quy trình tổng quát để ghi đè công việc.
- **Chạy vừa đủ:** L1 cho thay đổi nhỏ; L2 cho hết một batch; L3 trước đề nghị duyệt. Kết quả local chỉ hợp lệ cho commit được thử; khi có file chưa commit, không coi lần chạy là bằng chứng phát hành. Không chạy dịch vụ AI, Worker hay Vercel thật từ runner này.
- **Chưa duyệt production:** vẫn cần E2E cũ, thiết bị đích, Preview và CI/review/duyệt chính xác, cùng phép đo hạ tầng đại diện. Không push, deploy, tự xoay tài khoản hay vượt hạn mức. Hệ thống giảm việc đọc lại và chạy trùng; không đo được quota AI tiết kiệm thực tế.

Khi một quyết định thay đổi, nêu lý do, commit và bằng chứng tại đây; giữ lịch sử đã nêu trong các báo cáo cũ thay vì sửa kết quả quá khứ.
