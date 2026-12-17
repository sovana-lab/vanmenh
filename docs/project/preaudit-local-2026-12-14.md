# Hồ sơ local trước audit độc lập · 2026-12-14

**Không push, không deploy, chưa duyệt production.** Ứng viên kiểm tra: `8433e5e` trên `codex/reading-release`, thay đổi mã cuối `1201be7`. Các commit sau ứng viên chỉ lưu báo cáo, CSV/JSON và cập nhật dashboard.

## Cổng trên đúng ứng viên

- `pnpm run project:verify L3 qa --with-load` đạt trên cây sạch, đầu vào ổn định: build và kiểu; 323/323 test web; 10/10 ca đối chiếu; server 247 đạt và 1 opt-in bỏ qua; Axe bốn viewport và E2E mặc định desktop, mobile, giảm chuyển động đều đạt. Bundle entry 250.099 byte, không source map.
- Chạy riêng `VERIFY_SIBLING_SOVANA=1 pnpm run test:server`: 248/248 đạt. `pnpm run test:e2e:mumu 127.0.0.1:16384` qua ADB: 20/20 ở hai khung Android, [JSON](preaudit-mumu-2026-12-14.json). Không dùng kết quả này để đóng bài thử Galaxy A03s thật.
- [CORE-02](core-02-hidden-line-boundary-2026-12-14.md) sửa nguồn Dụng Thần trong WASM, không bỏ nguồn bảo vệ tám quy tắc. Hai golden Rust sai cùng digest trên Sovana trước và sau sửa. Không đổi kỳ vọng golden, không gọi toàn bộ suite native là xanh.

## HTTP loopback

Dữ liệu giả lập, payload được kiểm, mỗi lượt dưới 1.500 ms là đạt; P95 theo hạng gần nhất. Đây không phải đo hiệu năng serverless hay qua Internet.

| Phép đo | Đạt | P95 | Chậm nhất |
|---|---:|---:|---:|
| [Lượt đầu sau khi server local lắng nghe](preaudit-load-2026-12-14-cold.csv) | 12/12 | 220,43 ms | 220,43 ms |
| [Theo đợt, tối đa 24 đồng thời](preaudit-load-2026-12-14-burst.csv) | 286/286 | 821,55 ms | 1.014,34 ms |
| [Duy trì 5 phút, 8 lượt mỗi 10 giây](preaudit-load-2026-12-14-sustained.csv) | 240/240 | 328,52 ms | 442,00 ms |

## Không thể đóng từ máy local

| Mục | Cần gì |
|---|---|
| UI-02 | Galaxy A03s thật hoặc quyết định rõ ràng của người duyệt về thay đổi tiêu chí. MuMu không xác nhận phần cứng đích. |
| RELEASE-02 | Preview khớp đúng ứng viên. Không tự tạo khi có yêu cầu không deploy. |
| RELEASE-03 | Tải trên hạ tầng đại diện gồm khởi động trước khi lắng nghe, mạng và giới hạn phân tán. Bằng chứng local không thay được. |
| RELEASE-04 | CI, review và phê duyệt đúng mã. Audit Astra chưa diễn ra. |
| RELEASE-01 | Chờ các điều kiện trên. |

[Brief audit một phiên](ASTRA-AUDIT.md). Không có task local sẵn sàng khác trong bảng hiện tại.
