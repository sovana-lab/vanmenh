# VẬN MỆNH — Đường vân của Thời gian & Tọa độ

<p>
  <a href="https://vanmenh-tuvi.vercel.app"><img src="https://img.shields.io/badge/Live%20App-vanmenh--tuvi.vercel.app-D9381E.svg" alt="Live App" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  <a href="https://www.npmjs.com/package/sovana-mcp"><img src="https://img.shields.io/badge/Powered%20by-SOVANA%20Engine-10B981.svg" alt="Powered by SOVANA Engine" /></a>
  <a href="https://ko-fi.com/vanmenhtuvi"><img src="https://img.shields.io/badge/Support%20on-Ko--fi-FF5E5B?logo=ko-fi&logoColor=white" alt="Support on Ko-fi" /></a>
</p>

> **Dự án Mã nguồn mở Cộng đồng 100% Miễn phí (MIT License).** Nếu Vận Mệnh giúp ích cho bạn hoặc cộng đồng nghiên cứu Huyền học / Kỹ thuật phần mềm, bạn có thể ủng hộ duy trì hạ tầng qua [Ko-fi (`ko-fi.com/vanmenhtuvi`)](https://ko-fi.com/vanmenhtuvi) hoặc VietQR tích hợp trong ứng dụng.

Ứng dụng web tính toán và luận giải đa hệ (**Tử Vi Nam Phái · Tử Vi Đẩu Số Toàn Thư · Tứ Trụ Bát Tự Định Lượng · Chu Dịch Lục Hào**) chạy **100% trực tiếp trên trình duyệt (stateless client-side)**, không sử dụng máy chủ lưu trữ hay thu thập dữ liệu sinh thần cá nhân.

## Điểm nhấn Kỹ thuật

1. **Lịch pháp Thiên văn & Địa danh Lịch sử Việt Nam (`packages/geo-time`):**
   - Bảng lịch thiên văn nhị phân `ephemeris_1900_2100.bin` (`58,9 KB`) biên dịch ngoại tuyến từ dữ liệu hành tinh **NASA JPL `DE440s`**, loại bỏ sai số lượng giác dấu phẩy động trên toàn bộ `73.414` ngày (`1900–2100`).
   - Quy đổi hai chiều **Âm lịch ⇄ Dương lịch** (tự động phát hiện Tháng Nhuận, kiểm chứng khứ hồi `146.828` phép thử không lệch ngày) và đối chiếu các mốc chênh lệch lịch Sóc Vọng Việt Nam `UTC+7` (**Quyết định `121-CP`**) so với Bắc Kinh `UTC+8` (`1968`, `1985`, `2007`, `2030`).
   - Tra cứu địa danh lưỡng thời gian Việt Nam (**63 tỉnh cũ / ~700 quận huyện ↔ 34 tỉnh thành theo Nghị quyết `202/2025/QH15`**), tự động áp dụng lịch sử múi giờ Bắc/Nam (`1945 UTC+9`, `1960–1975` miền Bắc `UTC+7` / miền Nam `UTC+8`), tính **Giờ Mặt Trời Thật** (phương trình thời gian Jean Meeus) và góc phương vị trắc địa WGS-84 Vincenty.

2. **Nhân An Sao Tất Định & Giải Quyết Dị Biệt Đa Phái (`packages/kernel` · `packages/solver`):**
   - An đầy đủ **`109` sao** Tử Vi Nam Phái (`105` sao an bàn + `4` Tứ Hóa), bảng sáng tối Miếu/Vượng/Đắc/Hãm cho cả chính tinh và phụ tinh, cơ chế *Vô Chính Diệu* mượn sao xung chiếu, *Tam Không*, *Tuần/Triệt*, *Vòng Thái Tuế / Tứ Linh*, cùng `9` Lưu Động Tinh + `4` Lưu Niên Tứ Hóa + `12` Nguyệt Hạn Âm lịch.
   - Tách biệt hoàn toàn tính năng **Gieo Quẻ Hỏi Việc Thời Gian Thực** (`castDivinationAtInstant` — Mai Hoa Dịch Số & Lục Hào Nạp Giáp) khỏi giờ sinh của mệnh chủ.
   - **Định bàn Bayes mù (Bước 2):** Ngân hàng `48` câu hỏi đơn biến khách quan theo nhóm tuổi (`0%` lộ tên Địa chi) chấm xác suất trực tiếp trên **12 lá số ứng viên thực tế** của ngày sinh.

3. **Kho Tri Thức Cổ Thư Kiểm Chứng Thống Kê & Xuất Ấn Bản Ngoại Tuyến (`kb` · `apps/web`):**
   - `579` quy tắc luận giải chia thành 7 phân mảnh nạp động (`< 190 KB` mỗi gói JS), đính kèm nguyên văn chữ Hán, phiên âm Hán–Việt và **tỷ lệ hiếm thực nghiệm (`%`)** đo trên `100.000` lá số (`1900–2100`).
   - Xuất ảnh **Lá Số 12 Cung Truyền Thống** và **Bản Đồ Địa Hình & Tứ Trụ** độ phân giải Retina `3200×2400 px` (`.PNG` & `.SVG`) với `16` tệp phông chữ tiếng Việt `.woff2` nhúng trực tiếp và tùy chọn **ẩn danh tính & ngày sinh gốc** khi chia sẻ công khai.

## Cấu trúc Monorepo (`pnpm` Workspaces)

```text
vanmenh/
├── packages/
│   ├── geo-time/            # Lịch pháp thiên văn JPL DE440s, địa danh VN & Giờ Mặt Trời Thật
│   ├── kernel/              # Nhân an sao Tử Vi (Nam Phái & Toàn Thư), Tứ Trụ Bát Tự & Lục Hào
│   └── solver/              # Bộ suy diễn đồ thị DAG & Định bàn Bayes 12 lá số ứng viên
├── specs/                   # Dữ liệu nhị phân ephemeris, GIS Việt Nam & đặc tả cổ thư JSON
├── kb/                      # Kho 579 quy tắc luận giải phân mảnh lazy-load (@vanmenh/kb)
├── rectification-bank/      # Ngân hàng 48 câu hỏi Định bàn khách quan (@vanmenh/rectification-bank)
└── apps/
    └── web/                 # Ứng dụng Web tĩnh React + TypeScript + Vite (@vanmenh/web)
```

## Khởi chạy & Kiểm thử Cục bộ

Yêu cầu **Node.js >= 22** và **pnpm >= 10**:

```bash
pnpm install
pnpm run dev          # Chạy máy chủ phát triển tại http://localhost:5173
pnpm run typecheck    # Kiểm tra kiểu TypeScript trên toàn bộ 6 gói workspace
pnpm run test         # Chạy toàn bộ unit & integration tests (Vitest)
pnpm run build        # Đóng gói bản phân phối tĩnh vào apps/web/dist
pnpm run test:e2e     # Chạy kiểm thử trình duyệt thật Playwright + Axe WCAG 2.1 AA
```

## Giấy phép & Ghi công

Mã nguồn phát hành theo giấy phép **MIT** ([LICENSE](./LICENSE)). Chi tiết nguồn dữ liệu thiên văn, địa giới hành chính và các bộ kinh điển phạm vi công cộng được liệt kê đầy đủ tại [CREDITS.md](./CREDITS.md).
