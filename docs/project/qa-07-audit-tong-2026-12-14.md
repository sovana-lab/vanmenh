# QA-07 · Audit tổng Vận Mệnh local · 14/12/2026

Ứng viên duy nhất: dd67ff5d0acb4b335324922903ec68b823d81f7e, checkout sạch. Bản thử loopback 127.0.0.1:4177, chỉ mở trên máy Windows. Không push, không deploy, không gửi hồ sơ thật. UI-15, CORE-05 và UI-14 đã đóng bằng commit + test riêng.

## Kết quả

- **Web**: CORE-05 qua Chrome desktop/mobile với ID bỏ qua riêng, không đổi lượt; nhập mốc khi chưa có đáp án; vẫn đọc theo ngày mà không chốt giờ. Audit Studio qua bốn viewport Chromium/Axe và kiểm tháng 11 âm (14/12/2026), 2027 không còn nhãn hiện tại. Không thay cho Galaxy A03s thật.
- **Engine**: runner kiểm bản WASM tích hợp qua hợp đồng server (250 đạt, 1 bỏ), đối chiếu với Python/iztro (10 đạt), build và typecheck. Workspace web: 329/329. Ngoài runner, chạy Rust lockstep thật tại Sovana 8c261b40ea01c44f97eeea614623bb213caeedfb, rustc 1.99.0 + Cargo.lock đã khóa: 4 đạt, 2 fail cũ. Suite 1 digest nhận e4eddad8… và Suite 3 nhận 7cf507d7…, y nguyên CORE-04. Không đổi dữ liệu, mã hoặc golden để ép qua. [Chi tiết sai khác](core-04-rust-golden-2026-12-14.md).
- **Luận giải**: hồ sơ giả nam 24/01/1995, Hà Nội: 08:00 và 20:00 hiện nội dung khác nhau trên 390px và 1440px. Mùi có Tử Vi/Phá Quân với Tân Biên 14.1; Sửu có Vũ Khúc/Tham Lang với 14.4. Cụm Tân Biên, tổng hợp, nguồn và MCP: 66/66, gồm bộ Tân Biên 40 ca. Đây là kiểm tra dùng đúng căn cứ, không xác minh toàn bộ 1.863 mục hay độ đúng của dự báo.
- **MCP**: HTTP loopback phía handler tương đương tuyến MCP (serve-e2e dùng /api/agent?__mcp=1) đạt initialize, initialized (202), tools/list (12), và lập lá số với cùng đầu vào hai lần cho cùng structuredContent. Bộ hợp đồng MCP nằm trong nhóm 66 ca. Không kiểm CDN, rewrite Vercel, phiên từ máy khách thật hay tài khoản production.

## Runner L3 QA

Không lỗi trong phạm vi runner này.

| Cổng | Kết quả | Thời gian |
| --- | --- | ---: |
| Verification runner contract | pass | 0.16 giây |
| Data validation (compiled KB, Zhou Yi and rectification bank) | pass | 3.59 giây |
| TypeScript | pass | 14.36 giây |
| Workspace unit tests | pass | 121.87 giây |
| Sovana differential suite | pass | 5.04 giây |
| Server suite | pass | 29.71 giây |
| Production-format web build (local only) | pass | 16.03 giây |
| Built bundle size, lazy CJK and source-map checks | pass | 0.46 giây |
| Playwright / Axe (4 viewports) | pass | 28.6 giây |
| Legacy Playwright E2E (local) | pass | 39.4 giây |
| Short, direct local chart latency | pass | 2.58 giây |
| Loopback HTTP cold starts (12) | skipped | 0 giây |
| Loopback HTTP burst load | skipped | 0 giây |
| Loopback HTTP sustained load (5 min) | skipped | 0 giây |

Lệnh: PYTHONIOENCODING=utf-8 pnpm run project:verify L3 qa (đặt biến môi trường trong PowerShell). Không bật tải kéo dài. Vẫn còn chặn: Galaxy A03s thật, Preview đúng commit, tải tương đương production, CI/review và duyệt release. Hai golden Rust nêu riêng, không lẫn vào trạng thái runner L3. Chưa đo giữ chân người dùng thật.
