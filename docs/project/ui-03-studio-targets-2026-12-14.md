# UI-03 · Vùng bấm thanh Studio desktop (2026-12-14)

## Thay đổi và bằng chứng

Tại `881bfb2`, cổng khảo giờ 1440×900 đo được sáu nút cao 38–40 px thay vì tối thiểu 44 px ở cả Hoàng Giấy lẫn Sơn Mài ([kết quả gốc](qa-03-rectification-2026-12-14.md)). Ở `f68da6e`, sáu nút thật trong [StudioShell](../../apps/web/src/components/studio/StudioShell.tsx) có kích thước tối thiểu 44×44 px: Hồ sơ, Dễ hiểu, Toàn bàn 12 cung, Công cụ, đổi giao diện và tiện ích. Chỉ sửa kích thước nút, giữ hàng 56 px và đường viền, không đổi landing, điều hướng, màu hay cơ chế khảo giờ.

Audit Studio đo đúng sáu phần tử ở hai viewport desktop, buộc tất cả có vùng bấm >=44×44 px, cùng một hàng và thanh Studio không quá 57 px tính cả đường viền. Landing có thêm kiểm tra riêng vị trí đáy nút “Lập lá số” tại 1440×900. Cổng khảo giờ đo cả Sơn Mài và Hoàng Giấy, giữ nguyên tiêu chí cũ.

## Kết quả trên cây sạch `f68da6e`

| Lệnh | Kết quả |
|---|---|
| `pnpm run build` | Đạt; bundle entry 249.937 B, lazy-load font Hán và không có source map theo cổng bundle. |
| `pnpm run test:e2e --rectification-only` | Đạt desktop 1440×900 và mobile 375×812. Giữ hành vi trả lời ba câu, 12 lựa chọn thủ công và không suy giờ khi đọc chung. Kiểm tra kích thước và Axe đều qua. |
| `node apps/web/tests/e2e/studio-v2-audit.e2e.mjs` | Đạt tại 1440×900, 1280×800, 390×844 và 360×800: không Axe nghiêm trọng, tràn ngang hay lỗi console. Cả sáu nút đủ 44 px, cùng hàng ở hai viewport desktop. Đáy CTA landing: 884,3 px tại 1440×900, bằng mức đã ghi trước. |
| `pnpm run project:verify L1 ui` / `pnpm run project:verify L2 ui` | Cả hai đạt; gồm test giao diện chính/liên quan, kiểm tra dữ liệu biên dịch và typecheck web. |
| `pnpm run test:e2e` | Exit 1. Kiểm tra API/header, bundle và khảo giờ desktop đều qua. Sang ca nhập giờ chính xác, test tại `vanmenh.e2e.mjs:312` dừng ở `#tam-diem-heading` cũ. Chưa chạy các ca phía sau. |

**Kết luận:** `UI-03` hoàn tất. `QA-03` có thể làm tiếp: đối chiếu bước chờ tiêu đề cũ và các hành vi kế tiếp. Đã tái hiện riêng bằng Chromium localhost: vào đọc chung từ hồ sơ chưa biết giờ, mở “Sửa ngày giờ sinh”, nhập giờ chính xác và lập lại lá số. Bản Đọc Dễ Hiểu hiển thị, không có `#tam-diem-heading`; chuyển sang Toàn bàn thì đủ 12 cung. Không sửa test legacy ngoài phạm vi UI-03. Chưa đo thiết bị thật, chưa tạo Preview, không push/deploy. Kết quả local không phải phê duyệt production.
