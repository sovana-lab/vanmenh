# UI-22 và UI-23 · Giờ sinh chưa xác nhận

Nhánh `nguyenthanhthe/overnight-hour-integrity` bắt đầu từ `nguyenthanhthe/one-reading-pilot` tại `5928f271b60c2fff67423b8a1d2b9ffdbbd2f4ac`.

- `1e20432f040a2f5263256ed0227bdbbac6984f13` dùng cùng quy tắc hiển thị giờ ở bài luận, thanh hồ sơ, toàn bàn, tổng quan, bản in và hai bố cục poster. Kết quả được chọn từ đối chiếu ghi `estimated`. Chọn từ danh sách 12 khung giờ ghi `manual`. Giữ nguyên giờ do người dùng nhập khi lập lá số theo đồng hồ.
- `f2d121b1cf56431e8f2a0ce086703cd476ed0adb` dừng bộ câu hỏi sau ba lượt bỏ qua liên tiếp. Đọc theo ngày là hành động chính khi dừng và khi xem kết quả ở chế độ chưa rõ giờ. Mở gợi ý hoặc so sánh hai khung giờ cần thao tác riêng. Client vẫn gửi mã câu bỏ qua qua trường riêng và không sửa cách chấm điểm, phân phối xác suất hay phép an sao.

## Đối chiếu trước và sau

Hồ sơ tổng hợp nam sinh ngày 12/03/1990 tại Hà Nội, Chromium 1440×900 và 390×844. Trên bản gốc, cả ba giá trị khóa đều hiển thị `12:00:00` và `11:53:30 (Giờ Ngọ)` dù trụ giờ thay đổi. Sau sửa:

| Khóa | Nhãn kèm nguồn ước tính | Trụ giờ |
| --- | --- | --- |
| 0 | Khung giờ Tý · 23:00 – 01:00 | Mậu Tý |
| 3 | Khung giờ Mão · 05:00 – 07:00 | Tân Mão |
| 9 | Khung giờ Dậu · 17:00 – 19:00 | Đinh Dậu |

Đối chứng giờ nhập 08:17 vẫn hiển thị 08:17:00 và giờ Mặt Trời 08:10:27. Đối chứng bản in, hai poster và poster ẩn danh được kiểm trong Vitest. Bản Chromium kiểm thêm bản in trên tuyến thật, thanh hồ sơ ở Bát Tự, bài đọc và chiều rộng toàn bàn.

OpenCode đo 18 lần bấm bỏ qua. Kiểm thử đỏ tại base vẫn còn câu hỏi sau lần thứ ba ở cả hai kích thước. Kiểm thử xanh thấy dừng ở lần thứ ba, đúng một request khởi tạo và ba request bước, mọi mảng `answers` rỗng và toàn bộ `posteriors` bằng lúc khởi tạo. Hồ sơ ẩn danh đọc theo ngày với 0 request khảo giờ trước khi bấm thử. Luồng đối chiếu Ngọ/Mùi vẫn mở bài đọc đầy đủ với nhãn ước tính và URL `hs=estimated` khi chọn Ngọ.

## Kiểm thử và xem thử

- `pnpm run project:verify L1 ui` và `L2 ui` đạt trên `f2d121b` sạch. Kiểm dữ liệu, build, kiểm ngân sách bundle (237.999 byte) và kiểm thử đích bản in/poster cùng wizard đạt.
- `hour-integrity.e2e.mjs` chạy trên [preview loopback](http://127.0.0.1:4183/vi/east). `vanmenh.e2e.mjs --rectification-only` đạt desktop/mobile trong cùng batch. Có thể khởi động lại preview từ worktree bằng `node apps/web/scripts/serve-e2e.mjs --host 127.0.0.1 --port 4183` sau khi build và khi cổng trống.
- `studio-v2-audit.e2e.mjs` đạt ở 1440×900, 1280×800, 390×844 và 360×800, không có lỗi Axe critical/serious hay tràn ngang ở các trạng thái bài audit kiểm.
- Ba bộ kiểm thử máy chủ dành cho khảo giờ đạt 15/15. Bộ web rộng vẫn đỏ ở điều hướng Gieo Quẻ từ landing, nút sang phiên bản Tây phương và nút Chia sẻ phục vụ AI Master Prompt. Ba lỗi này tái hiện trên `5928f27`. Bộ server rộng có 249 đạt, 1 bỏ qua và 1 lỗi ngưỡng thời gian của expert synthesis (2.993 ms trên ngưỡng 1.500 ms khi chạy đồng thời). Tệp này chạy lẻ đạt 13/13 ở ứng viên và base. Chưa có kết luận về tải thực tế.
- Lệnh `test:guardrails` trong repo mặc định gọi hai endpoint công khai. Lượt chạy đã gửi 14 yêu cầu kiểm thử mặc định, không chứa hồ sơ sinh hay artifact. Các lượt Chromium đối chiếu nguồn giờ dùng loopback. Không có thay đổi cấu hình, push hoặc deploy.
- Kết quả này dùng hồ sơ tổng hợp. Chưa kiểm thiết bị Galaxy A03s thật, cách người dùng hiểu các chân dung, hay hiệu năng và cổng phát hành. Nhãn cũ `hs=manual` không đủ căn cứ để phân biệt nguồn lựa chọn. Hộp sửa hồ sơ và cách trình bày chi tiết hai chân dung vẫn cần đánh giá riêng.
