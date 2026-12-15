# UI-20 · Luận liên tục mặc định, kiểm thử offline

Theo chỉ đạo chủ repo, không mở server, dashboard live hoặc trình duyệt. Nhánh này giữ nguyên các đối chiếu nguồn UI-20 và không thay engine/API.

## Bản đồ sáu phần hiện có

`api/_lib/expertSynthesis.ts` đã tạo sáu chương: (1) bản thân: Mệnh, Thân, Phúc Đức; (2) nghề: Quan Lộc, Mệnh, Thiên Di; (3) tài sản: Tài Bạch, Điền Trạch, Phúc Đức; (4) tình cảm: Phu Thê, Tử Tức, Quan Lộc; (5) sức khỏe: Tật Ách và Nhật Chủ Bát Tự; (6) đại hạn, lưu niên, lưu nguyệt. Đây là **map engine**, không chứng minh toàn bộ câu trong sáu chương đã được rà nguồn hay sẵn sàng đưa ra mặc định. Đặc biệt chưa có căn cứ để ghép Nhật Chủ vào phần sức khỏe hay đưa các suy luận Bát Tự cùng câu hỏi thành đối chiếu độc lập.

Bài đọc mặc định giờ giữ bốn phần luận đã có theo cung, thêm nhãn Bản thân cho phần kết luận hiện có và một phần Theo năm chỉ khi dữ liệu lưu niên/tiểu hạn xác định cả hai cung. Theo năm hiện **chỉ nêu vị trí**, chưa phải lời luận sâu. Khi thiếu giờ hoặc dữ liệu invariant, giữ bài đọc theo ngày; không dựng đủ sáu phần. Nút mở bản sáu chương được bỏ khỏi bàn và inspector. Các đoạn có ích và nguồn của bốn phần vẫn được giữ; không tự động đưa nguyên sáu chương engine vào bài vì nhiều câu chưa được xác minh.

Bỏ khối danh sách nên làm/tránh ở phần cẩm nang, bản in, tổng quan năm, lưu nguyệt và briefing; bỏ nút tạo thẻ Story khỏi briefing. Nội dung dữ liệu và API không bị xóa. Nút Hợp bàn nằm trong menu công cụ phụ; luồng App → menu → trang công cụ → hộp thoại đối chiếu hai lá số được thử DOM với dữ liệu tổng hợp. Sửa định tuyến để trang Hợp bàn không bị ép sang bảng Bát Tự. Thời gian chưa rõ vẫn được kiểm trong test Hợp bàn hiện có.

## Khoảng trống

Chưa đạt yêu cầu **sáu chương sâu mặc định**: phần bản thân chưa có đủ diễn giải đã rà Mệnh–Thân–Phúc Đức; bốn mục giữa chỉ có lát cắt được triển khai, chưa phủ mọi nhánh nguồn; phần năm chưa có luận hạn được thẩm định điều kiện. Chưa rà mọi biến thể, sao mượn và nguồn của sáu chương engine; chưa khẳng định bài đọc hoàn chỉnh. Không ép Bát Tự để đủ chương. Các đường dữ liệu, in ấn và liên kết cũ vẫn tồn tại; một số câu khuyên tự nhiên bên trong đoạn luận hiện hữu và công cụ phụ chưa được rà hết. UI-20 vẫn todo.

Kiểm tra bằng DOM, unit, typecheck và build offline; chi tiết kết quả được ghi trong CHECKS.csv. Không chạy server/preview, browser, guardrails, push hay deploy.
