# QA-03 · Luồng khảo giờ và cổng E2E (2026-12-14)

## Phạm vi và tái hiện

Kiểm thử ở localhost trên Windows/Chromium; dữ liệu sinh đều là fixture. Không đổi mã ứng dụng, điều kiện luận giải, cấu hình Preview hay production. Ở `24b78a7`, `pnpm run test:e2e` đã qua kiểm tra bundle và các tuyến/header, sau đó timeout khi chờ tiêu đề cố định “Tìm Lại Giờ Sinh Qua Các Mốc Cuộc Đời”. Giao diện thực tế dùng câu hỏi làm tiêu đề, không tự khóa giờ theo dấu cũ.

Bài E2E hiện trả lời ba câu, kiểm tra câu và đáp án không lộ Địa Chi hay thuật ngữ nội bộ, xem kết quả chưa đủ căn cứ, thử mở bảng đúng 12 lựa chọn vốn thu gọn, rồi đọc phần chung mà không chọn giờ. Thử vào Toàn bàn và xác minh vẫn có thông báo chưa xác nhận giờ, không tạo lưới 12 cung; sau đó trở về bài đọc. Nhánh chạy mục tiêu dùng cùng hàm như bộ đầy đủ; không bỏ kiểm tra kích thước, Axe hoặc lỗi trình duyệt. Chỉ stub script Vercel Insights trên máy chủ test local vì ở đó không có dịch vụ Vercel; không dùng kết quả để kết luận Insight trên Preview/production.

## Kết quả trên cây sạch `881bfb2`

| Lệnh | Kết quả |
|---|---|
| `pnpm run build` | Đạt; bundle chính 249.981 B. Cổng E2E xác nhận ngân sách bundle, lazy-load font Hán và không source map. |
| `pnpm run test:e2e --rectification-only` | Hành vi khảo giờ đạt ở desktop 1440×900 và mobile 375×812, không có lỗi console theo bài mục tiêu. Exit 1 do kiểm tra vùng bấm ở thanh điều hướng Studio desktop, cả hai giao diện. Mobile không có lỗi trong cổng mục tiêu. |
| `pnpm run test:e2e` | Tuyến/header, bundle và hành vi khảo giờ desktop đạt. Exit 1 ở cùng kiểm tra vùng bấm desktop; các phần phía sau chưa chạy, không kết luận toàn bộ E2E đạt. |
| `node apps/web/tests/e2e/studio-v2-audit.e2e.mjs` | Đạt 4 viewport 1440/1280/390/360 px: không lỗi Axe nghiêm trọng, tràn ngang hoặc lỗi console trong audit; luồng khảo giờ hiện tại cũng đạt. |
| `pnpm run project:verify L1 qa` / `pnpm run project:verify L2 qa` | Đạt: runner, hợp đồng QA, kiểm tra dữ liệu đã biên dịch và hồi quy API/MCP/Worker local. |

**Điểm chặn UI-03:** Trong trạng thái kết quả khảo giờ desktop, sáu nút của [thanh Studio](../../apps/web/src/components/studio/StudioShell.tsx) có chiều cao 38–40 px thay vì tối thiểu 44 px theo quy ước dự án. Hai nút chế độ “Dễ hiểu” và “Toàn bàn 12 cung” cao 38 px; nút Hồ sơ, Công cụ, đổi giao diện và tiện ích cao 40 px. Hai nút sau còn rộng 40 px. Tái hiện ở 1440×900 bằng lệnh có `--rectification-only`; xảy ra ở cả Sơn Mài và Hoàng Giấy. Một lượt Axe không thay phép đo kích thước theo quy ước. Cần chỉnh vùng bấm của thanh Studio ở phiên riêng và chạy lại lệnh mục tiêu lẫn toàn bộ E2E; không giảm ngưỡng hoặc bỏ qua phép thử.

**Trạng thái:** `QA-03` còn vướng cổng đầy đủ. Chưa duyệt production, chưa thử thiết bị đích, Preview đúng mã hoặc tải trên hạ tầng đại diện. Báo cáo phát hành lịch sử [không bị ghi đè](../../kb/recheck-merged-2026-12-14.md).
