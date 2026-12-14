# Bàn giao ngắn cho phiên sau

1. Từ gốc Vận Mệnh, chạy `git status --short --branch` và `git rev-parse --short HEAD`. Nếu có thay đổi từ phiên khác, giữ nguyên và dùng worktree riêng trước khi sửa. Mở [dashboard live](http://127.0.0.1:4381/) sau khi chạy `pnpm run project:live`, hoặc xem [STATUS.md](STATUS.md) / [dashboard.html](dashboard.html) offline.
2. Chọn đúng **một** ID còn mở. `pnpm run project:batch KB-01` in prompt ngắn để copy (hoặc copy trong dashboard). `pnpm run project:evidence KB-01` chỉ in điều kiện, chỉ dẫn và trích đoạn giới hạn cho 8–10 ID trong batch đó. Tệp gốc thiếu hoặc mục chỉ dẫn không lấy được thì ghi chưa xác định, không đoán.
3. Đánh dấu `doing` và ghi worktree/người giữ batch trong `TASKS.csv`. Không tự mở rộng từ rà chữ sang sửa engine, từ engine sang giao diện hay từ local sang release. Nếu có thiếu điều kiện engine, ghi task riêng với fixture nhỏ.
4. Khi kết thúc, ghi phát hiện/căn cứ và test vào repo; test L1 sau nhóm thay đổi, L2 ở cuối batch. Giữ task `todo` hoặc `blocked` nếu thiếu bằng chứng; mục `done` phải có commit chứa việc làm và ít nhất một kiểm tra đạt từ commit chứa nó. Có thể ghi commit triển khai trước rồi cập nhật tracker ở commit kế tiếp để tránh tự tham chiếu.
5. Trang live tự đọc thay đổi của Git, `TASKS.csv`, `CHECKS.csv` và `.project-checks/latest.json` khoảng mỗi 2 giây khi tab đang hiển thị. Không cần tạo lại HTML để thấy trạng thái live. Trang không đọc lời kết thúc của Codex: session phải ghi trạng thái và bằng chứng ở bước 4. Nếu session làm ở worktree khác, chạy `pnpm run project:live --port 4382` tại đó hoặc đợi tích hợp vào checkout hiện tại.
6. Khi đổi hồ sơ dự án, chạy `pnpm run project:snapshot` và `pnpm run project:check` để giữ bản offline đồng bộ, rồi commit đúng phạm vi. `pnpm run project:status` tạo `docs/project/dashboard.local.html` ngoài Git khi cần một bản đọc không có máy chủ. Không cần dùng `/goal` lớn. Không push/deploy nếu chủ dự án chưa đổi yêu cầu.

**Mốc hiện tại:** hồ sơ kiểm tra ứng viên là `0dfc240`, bàn giao ghi ở `fbc2275`. Có ba việc không được coi đã xong: bộ E2E cũ, các phép thử ngoài máy, và phê duyệt production. Bài tải 5 phút tại localhost đã chạy; không cần lặp lại trước mỗi lần chỉnh lời.

Báo cáo kết thúc ≤300 từ: ID batch, số mục đã kiểm/sửa/chưa đủ căn cứ, lệnh và kết quả, commit, điểm bàn giao. Chỉ đọc báo cáo dài hơn nếu brief trỏ tới phần cần dùng.
