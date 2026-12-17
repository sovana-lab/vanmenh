# QA-05 · Kiểm kê dashboard khi tất cả batch nguồn đã đóng

Sau khi chốt `KB-01`–`KB-05`, `pnpm run project:test` báo lỗi vì bài kiểm kê chỉ xét batch còn mở và buộc danh sách không rỗng. `d574907` tiếp tục ràng buộc các batch đã ghi nhận có 8–10 ID và không trùng, không phụ thuộc trạng thái mở/đóng.

Đạt 4 unit Python và 7 unit runner Node. `pnpm run project:dashboard-smoke --live` đạt ở 360/1440 px, kiểm tra cập nhật Git/trạng thái/test/bằng chứng, phục hồi sau lỗi đồng bộ, quyền riêng tư và trợ năng. `project:audit-data` vẫn khớp 172 mục hiệu lực qua hai lớp API; không viết lại dữ liệu.
