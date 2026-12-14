# CORE-01 · Đặc tả và kiểm thử Nguyệt Phá (2026-12-14)

**Nguồn:** Tăng San Bốc Dịch 251–255. Nguyệt Kiến xung gọi là phá. Đoạn 253 thuật lại quan điểm coi phá là mất tác dụng; đoạn 255 phân biệt hào động, biến và trường hợp tĩnh không được Nhật thần/hào động sinh trợ. Sách còn nêu thời điểm giải phá; fixture không xác nhận ứng kỳ hay kết quả việc hỏi.

**Điều kiện đã kiểm:** kernel lấy chi tháng cộng sáu để xác lập Nguyệt Phá. Hào động hoặc được Nhật/hào động khác sinh trợ có thể gắn nhãn được trợ, nhưng không bỏ cờ Nguyệt Phá. Việc cùng chi tháng không thể đồng thời là xung tháng; không xem nhánh kiểm tra này như một ngoại lệ quan sát được. DAG trên hào chỉ đọc từng cờ/nhãn đã tính, không chạy thời gian dự báo.

[Fixture](../../tests/server/liuyao-moon-break-contract.test.ts) giữ cùng hào Thế Dậu tháng Mão để tách 4 ca: tĩnh không trợ, chính hào động, hào khác động trợ và Nhật cùng hành. Đều còn cờ Nguyệt Phá, chỉ ca đầu có nhãn phá không trợ. `project:verify L2 engine` tại `39f754e` đạt, gồm 10 test đối chiếu. Không sửa repo Sovana hay bỏ giới hạn lời luận.
