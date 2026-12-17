# UI-06 · Font chữ Hán tải theo nhu cầu

`ff364be` thêm bản Chiron Hong Kong đã rút theo câu Hán trong kho và Chu Dịch: 1.662/1.674 mã Unicode, 354.112 byte WOFF2; 12 mã ngoài bản con dùng font dự phòng. Bản build không thêm cả 17,6 MB font normal của gói gốc. Giữ OFL và [script tái tạo](../../apps/web/scripts/subset-classical-hanzi.py). Font vẫn nằm trong CSS tải sau, dùng cho chữ Hán ở X-Ray.

Build, audit 4 viewport và L2 UI đạt trên cây sạch. E2E qua kiểm tra font không tải trên landing, mở X-Ray, tải font có chữ 易 và qua các kiểm tra X-Ray; tiếp theo trả lời Hỏi Chuyên Gia thành công rồi dừng vì vùng bấm. Không nới phép đo. Phần Hỏi Chuyên Gia có ba điều khiển đầu ngăn cao 26–28 px và nhiều nút thuật ngữ trong câu cao khoảng 28,6 px. Hai vấn đề được tách riêng vì ép hàng chục nút trong đoạn văn lên 44 px có thể làm giãn, lệch dòng. Không push/deploy.
