# UI-20 · Bàn giao 2026-12-15

Trạng thái: chưa thực hiện; UI-20 vẫn todo. Điểm xuất phát `1b57ae7ea3ffc85985d502154673e4d663ef716c`, nhánh `nguyenthanhthe/ui20-source-comparison`, ban đầu sạch. QA-08 đã done.

Đã đọc brief UI-20, handoff, DESIGN, CONTRIBUTING và lát cắt UI-18. `reviewedTopicContext.ts` hiện chỉ bao phủ Thiên Tướng Đắc đơn thủ và Liêm–Sát Đắc trong điều kiện được rà cho Quan Lộc/Phu Thê; đây không phải toàn bộ Tân Biên. Chưa kiểm chứng nguồn Bát Tự độc lập cho nhận định cụ thể, chưa nối hai hệ hoặc sửa mã.

Còn lại: xác minh fixture và nguồn Bát Tự cho từng mệnh đề; thực hiện bài đọc liền mạch, phân biệt phạm vi bổ sung và bất đồng cùng câu hỏi, gắn yếu tố/trụ, phương pháp và nguồn; kiểm thử thay đổi độc lập hai đầu vào, thiếu/không liên quan, bất đồng, bất biến placeholder ngày/giờ không biết; giữ nhãn ước lượng và luồng bỏ qua ba lần. Kiểm thử trình duyệt từ điểm vào người dùng bằng dữ liệu tổng hợp và ghi số chính xác; chạy L1/L2 phù hợp trừ test:guardrails theo yêu cầu. Chưa chạy kiểm thử, chưa mở 4185/4383, chưa kiểm tra production. Không coi công việc hay phạm vi Tân Biên đã hoàn tất.
