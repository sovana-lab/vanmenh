# Cổng kiểm thử và cách ghi kết quả

`CHECKS.csv` là sổ máy đọc được. Mốc `0dfc240` trong [báo cáo hợp nhất](../../kb/recheck-merged-2026-12-14.md) là bằng chứng lịch sử, không phải kết quả của mọi commit sau đó. Ở `f68da6e`, [E2E khảo giờ và cổng Studio đã đạt](ui-03-studio-targets-2026-12-14.md); E2E đầy đủ còn dừng ở tiêu đề cũ trong ca nhập giờ chính xác. 538 yêu cầu localhost dưới 1,5 giây không đo được hạ tầng production. Không nâng tình trạng từ `fail` hoặc `not_run` khi chưa có bằng chứng mới.

| Cấp | Khi nào | Mặc định |
|---|---|---|
| L1 | Sau thay đổi nhỏ | Kiểm thử mục tiêu của nhóm `kb`, `engine`, `ui`, `qa` hoặc `docs`. |
| L2 | Khi chốt một batch | Kiểm tra dữ liệu đã biên dịch và hồi quy rộng hơn theo nhóm; xem kế hoạch trước. Nếu sửa quy tắc nguồn, tự chạy `node kb/compile_kb.mjs` rồi kiểm tra diff trước khi cập nhật bảng đối chiếu. |
| L3 | Trước khi đề nghị duyệt | Hồi quy đầy đủ, kiểu, build, bundle, hai cổng trình duyệt và phép đo ngắn. Thêm `--with-load` khi cần các lượt lạnh, tải đợt và duy trì 5 phút. Không thay thiết bị thật, Preview, tải trên hạ tầng đại diện hoặc duyệt của chủ dự án. |

```bash
pnpm run project:verify L1 kb --plan
pnpm run project:verify L1 kb
pnpm run project:verify L2 engine --plan
pnpm run project:verify L3 qa --with-load --plan
```

Runner chỉ ghi kết quả thô vào `.project-checks/` (không commit). Bảng `project:live` tự hiển thị lượt mới sau khi runner kết thúc và phân biệt khi HEAD khác hoặc checkout không sạch. `pnpm run project:status` cập nhật bản offline một lần. Cập nhật `CHECKS.csv` bằng kết luận có bằng chứng được lưu trong repo; lưu **commit mã đã thử**, ngày, lệnh/phạm vi, trạng thái đều qua/không qua/chưa chạy và đường dẫn chứng cứ. Kết quả bị bỏ qua hoặc giả lập không phải lượt chạy thực tế. Không dán secrets hoặc dữ liệu hồ sơ vào log commit.

`validate:data` kiểm tra đồng bộ kho, không viết lại dữ liệu. Với kho nên chạy lần lượt các script nguồn/chữ được nêu trong brief của batch. Một số ca đối chiếu cần kho `sovana` và các engine bên cạnh; mục bỏ qua phải báo là bỏ qua. Runner giữ mặc định của bài kiểm tra sibling. Khi có đúng fixture và kho đối chiếu, chạy riêng `pnpm run test:server` với `VERIFY_SIBLING_SOVANA=1` để có bằng chứng đó. Các test dùng worker, Vercel hoặc TTS đang hoạt động để thử production không có trong runner local; chỉ chạy khi được phép đúng môi trường.

- `pnpm run project:audit-data` so kiểm kê với catalog hiệu lực của API theo chỉ dẫn thật, không sinh lại CSV.
- Với kho chữ Hán nằm bên ngoài worktree, đặt `VANMENH_KNOWLEDGE_DIR` trỏ đến thư mục `knowledge` trước khi lấy mẩu nguồn. Lệnh không tìm hoặc tải tài liệu online.
- Mỗi lượt runner có khóa riêng trong `.project-checks` để không chạy đè cùng một checkout. Nếu ô khóa còn sau khi tiến trình bị dừng cưỡng bức, xác minh tiến trình và server thử nghiệm đã dừng trước khi dọn khóa. Không chạy `audit:live` để thay cho kiểm tra ứng viên local; mặc định của nó là site Vercel đang chạy.
- Cổng dashboard: `pnpm run project:test` (unit), `pnpm run project:check` (ảnh chụp) và `pnpm run project:dashboard-smoke` (mở HTML thật bằng trình duyệt ở 360/1440 px). Sau `project:status`, thêm `--local` để kiểm tra bản offline theo HEAD. `pnpm run project:dashboard-smoke --live` dùng repo thử riêng để xác nhận trang đang mở nhận commit, đọc kết quả mới, giữ bộ lọc và báo lỗi đồng bộ.
