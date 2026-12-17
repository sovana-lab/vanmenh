# UI-09 · Giữ nghi lễ gieo quẻ mở đến khi người xem đóng

- Ở `986c892`, nút gieo nhanh bấm được nhưng bảng sáu hào không hiện. Đổi định danh bundle khi gửi sáu hào làm ngăn gieo quẻ bị tháo trước khi kịp hiển thị bước hoàn tất.
- `89db16c` chỉ gửi sáu hào khi người xem chọn xem luận giải hoặc đóng ngăn, gồm Escape; không gửi quẻ thiếu hào và không gửi lặp. Bảng chi tiết mở lại khi bundle mới của quẻ gieo đồng xu đã sẵn sàng; lần lập theo thời khắc đầu tiên vẫn xếp gọn.
- `pnpm --filter @vanmenh/web exec vitest run tests/personalization-and-coin-ritual.test.tsx`: 3 đạt, bao gồm gieo từng hào, gieo nhanh, mở/đóng và không gửi quẻ dở. Build đạt; E2E desktop thấy bước hoàn tất, bấm xem luận và thấy sáu hào ở phương thức gieo đồng xu. L2 UI trên cây sạch `a70ea6c` cũng đạt, chứa bản sửa này.
