# Vận Mệnh · Trạng thái dự án

> Tệp tự sinh. Chỉnh TASKS.csv, CHECKS.csv và BASIS.json; chạy project:snapshot. Không sửa tay.

**Chưa duyệt production.** Bằng chứng tại mã `0dfc240`; [bàn giao](../../kb/recheck-merged-2026-12-14.md) `fbc2275`, 2026-12-14.

[Mở dashboard local](dashboard.html) · [Bảng việc](TASKS.csv) · [Tiêu chí kiểm thử](TEST-RESULTS.md) · [Brief phiên sau](HANDOFF.md)

| Mảng | Đã có bằng chứng | Đang làm | Chưa làm | Đang vướng |
|---|---:|---:|---:|---:|
| Kho luận giải | 2 | 0 | 5 | 0 |
| Engine lá số | 1 | 0 | 3 | 0 |
| Giao diện | 2 | 0 | 0 | 1 |
| Kiểm thử | 3 | 0 | 1 | 0 |
| Production | 0 | 0 | 0 | 4 |

## Điểm chặn phát hành

- **UI-02 · Thử luồng chính trên Galaxy A03s thật:** Lần trước ADB chỉ thấy ALT-AL10; chưa kiểm trên thiết bị đích.
- **QA-03 · Cập nhật E2E cũ theo hợp đồng khảo giờ hiện hành:** Đã xác nhận sửa hồ sơ với giờ chính xác mở bài Đọc Dễ Hiểu và đủ 12 cung. E2E đầy đủ hiện chờ #tam-diem-heading; chưa kiểm tra các đoạn phía sau.
- **RELEASE-02 · Preview và duyệt thử đúng commit:** Chưa có Preview của ứng viên; không tự tạo, không push hay deploy.
- **RELEASE-03 · Đo tải trên môi trường tương đương production:** Số liệu loopback không bao gồm mạng hay khởi động serverless.
- **RELEASE-04 · Có CI, review và người có quyền duyệt ứng viên:** Không có phê duyệt production cho mốc này. Các cổng local không thay người duyệt.

## Dữ liệu đang theo dõi

- **1863** quy tắc; nhãn kho: 1047 verified, 809 diễn giải, 7 dị bản/tranh luận. Đây là nhãn dữ liệu, không phải số kết luận đã chứng minh.
- Bảng hiệu lực đã ghi nhận có **172** dòng lịch sử, **0** lời còn nguyên. Sàng lọc **10** trích đoạn, còn **0** cờ so chữ. Không gộp các số này thành tổng mục chưa rà.
- Sổ nguồn **840** dòng; **8** nhóm có cùng hệ/chủ đề/điều kiện cấu trúc, **0** nhóm khác nhãn cát–hung. Cùng điều kiện không tự động là trùng ý.

## Các batch kiến thức kế tiếp

| ID | Gói việc | Số ID | Trạng thái |
|---|---|---:|---|
| `KB-01` | Thẩm định ngữ cảnh của 10 trích đoạn giữ lại | 10 | Chưa làm |
| `KB-02` | Xác định đúng nguồn cho sáu mục và rà bốn ngoại suy | 10 | Chưa làm |
| `KB-03` | Kiểm tra điều kiện ngoại suy theo cung, nhóm một | 10 | Chưa làm |
| `KB-04` | Kiểm tra điều kiện ngoại suy theo cung, nhóm hai | 10 | Chưa làm |
| `KB-05` | Đối chiếu bảy dị bản và ba cách cục có giới hạn | 10 | Chưa làm |

Tạo prompt: `pnpm run project:batch KB-01`. Mở bảng tự cập nhật bằng `pnpm run project:live` hoặc tạo bản HTML offline bằng `pnpm run project:status`.
