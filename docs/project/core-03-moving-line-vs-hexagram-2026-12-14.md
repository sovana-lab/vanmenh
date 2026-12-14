# CORE-03 · Phân biệt hào biến và quẻ biến (2026-12-14)

Tăng San Bốc Dịch 5273–5277 nói quái gốc biến quái khác: ví dụ Tốn Mộc → Khảm Thủy cho biến sinh; Chấn Mộc → Càn Kim cho biến khắc. Không dùng các ví dụ đó để xác nhận cờ một hào. Trong Sovana, Hồi Đầu Sinh/Khắc kiểm tra hành của hào biến so với hào động cùng vị trí. Các cờ quẻ đọc từ danh sách chẩn đoán của bản quẻ, quẻ biến, chuyển tiếp Hợp↔Xung hoặc nội/ngoại quái đối với Ngâm.

[Fixture](../../tests/server/liuyao-line-hexagram-contract.test.ts) xác nhận 6 ca: Lục Hợp tĩnh không có Hồi Đầu; một hào Hồi Đầu Sinh hoặc Khắc không bắt buộc có Lục Hợp/Xung ở quẻ biến; quẻ biến Hợp không tự xác nhận Xung hóa Hợp; hai hướng chuyển tiếp có cờ riêng. Kiểm thử `project:verify L2 engine` ở commit sạch `1bd7a99` đạt. Không thay điều kiện hoặc sửa Sovana.
