# Ứng viên local Vận Mệnh · 2026-12-14

**Chưa duyệt production. Không push/deploy.** Ứng viên mã kiểm tra là `e923829` trên `codex/reading-release`. Commit ghi bằng chứng sau đó chỉ đổi hồ sơ tiến độ và thêm CSV đo, không đổi mã chạy.

## Cổng đã chạy

- `pnpm run project:verify L3 qa` trên cây sạch `e923829`: dữ liệu, kiểu, unit workspace, server, 10 ca đối chiếu, build, kiểm bundle, Axe bốn kích thước, E2E mặc định và latency ngắn đều đạt. Web 323/323. Runner mặc định có 247 test server đạt và 1 bỏ qua; lần riêng `VERIFY_SIBLING_SOVANA=1 pnpm run test:server` trên `92a69a3` đạt 248/248, có bài Sovana đó. Giữa hai mốc, diff chỉ cập nhật unit test từ điển; không đổi server.
- Lượt đầu `L3 qa --with-load` bắt hai unit test từ điển còn chờ nhãn truy cập cũ. `e923829` cập nhật tên chứa nguyên chữ nhìn thấy và kiểm nút vẫn mở mục từ chính xác. Lượt đầu không được tính là L3 đạt; lượt xác nhận cây sạch ở trên mới là bằng chứng L3.
- Kiểm kê 172 mục hiệu lực qua hai lớp API khớp. Năm batch ưu tiên kiểm 50 mục, sửa 41; giữ bảy dị bản tách riêng, không xác nhận toàn bộ nội dung kho. CORE-01 và CORE-03 có ma trận hồi quy; CORE-02 chỉ có ca bảo vệ hiện hành, chưa sửa kho Sovana.
- Dashboard live đã kiểm cập nhật Git, trạng thái, bài thử và phục hồi ở 360 và 1440 px. [Luồng Studio](qa-03-studio-e2e-2026-12-14.md) có khảo giờ, Toàn bàn, X-Ray, Hỏi Chuyên Gia, gieo sáu hào, link ẩn danh và xuất ảnh.

## Phép tải cục bộ

Runner dùng HTTP loopback với hồ sơ sinh giả lập, kiểm cả nội dung trả về và ngưỡng từng lượt dưới 1.500 ms. P95 theo hạng gần nhất. Lượt dài mang mốc bắt đầu `92a69a3`; có commit unit test nói trên trong lúc chạy, nên không mô tả nó là một lượt L3 ổn định. So sánh hai mốc bằng `git diff --name-status 92a69a3..e923829`: chỉ `apps/web/tests/GlossaryText.test.tsx` thay đổi. Không đổi bản thực thi, cấu hình benchmark hay dữ liệu giữa hai mốc.

| Kịch bản | Lượt hợp lệ dưới 1.500 ms | P95 | Chậm nhất |
|---|---:|---:|---:|
| [Yêu cầu đầu sau khi server đã lắng nghe](qa-local-load-2026-12-14-cold.csv) | 12/12 | 225,65 ms | 225,65 ms |
| [Tải theo đợt, tối đa 24 đồng thời](qa-local-load-2026-12-14-burst.csv) | 286/286 | 896,97 ms | 1.121,87 ms |
| [Duy trì 5 phút, 8 lượt mỗi 10 giây](qa-local-load-2026-12-14-sustained.csv) | 240/240 | 528,66 ms | 612,29 ms |

## Điều kiện còn thiếu

- `UI-02`: ADB chỉ thấy ALT_AL10, không phải Samsung Galaxy A03s đích. Chromium 375×812 và bốn viewport không thay thiết bị thật.
- `RELEASE-02/03/04`: cần Preview đúng mã, tải đại diện qua mạng/cold start trước khi nhận request và giới hạn phân tán, CI và review/phê duyệt. Mốc loopback không bao gồm những điều kiện này. Không tự tạo Preview, push hoặc deploy.
- `CORE-02`: thay đổi mô hình Phi/Phục cần thực hiện ở checkout Sovana rồi tích hợp và chạy lại fixture. Không chỉnh checkout bên cạnh trong vòng này.
