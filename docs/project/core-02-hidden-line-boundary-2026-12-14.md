# CORE-02 · Giới hạn Dụng Thần ẩn cùng vị trí với Phi (2026-12-14)

Đã đọc giải thuật ở Sovana `dcfdcfb` (không sửa checkout đó). Phân tích Dụng Thần trả nguồn và số vị trí; phép chẩn đoán `DUNG_THAN` trong DAG hiện tìm theo số vị trí trong các hào hiện, có thể lấy Phi thay cho Phục khi chung ô. Bản Vận Mệnh đang giới hạn tám chẩn đoán vào nguồn `HEXAGRAM_LINE`. [Fixture hiện có](../../tests/server/liuyao-hidden-dung-than.test.ts) xác nhận cùng một ca Phục, bản bỏ chặn đọc được Phi, bản đang dùng không tạo nút nhầm; ca hào lộ vẫn chạy. Đã chạy lại trong L2 engine sạch `39f754e`.

Xử lý gốc thuộc repo Sovana: giải quyết vai trò/nguồn trước rồi mới dùng vị trí, giữ danh tính hào Phục khi phân loại, kiểm thử riêng hào lộ, Phục cùng vị trí và nguồn Nhật/Nguyệt. Chưa sửa solver ở ngoài repo được giao; không tháo chặn trong Vận Mệnh.
