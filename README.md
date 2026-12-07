# VẬN MỆNH — Đường vân của Thời gian & Tọa độ

<p>
  <a href="https://vanmenh-tuvi.vercel.app"><img src="https://img.shields.io/badge/Live%20App-vanmenh--tuvi.vercel.app-D9381E.svg" alt="Live App" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  <a href="https://www.npmjs.com/package/sovana-mcp"><img src="https://img.shields.io/npm/v/sovana-mcp?color=10B981&label=npm%20sovana-mcp" alt="npm sovana-mcp" /></a>
  <a href="https://github.com/sovana-lab/vanmenh/actions/workflows/ci.yml"><img src="https://github.com/sovana-lab/vanmenh/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
</p>

> **Dự án Mã nguồn mở Cộng đồng 100% Miễn phí (MIT License)** — tác giả **Nguyễn Thanh Thế ([Sovana Lab](https://github.com/sovana-lab))**. Không quảng cáo, không paywall, không thu phí.

**VẬN MỆNH** là ứng dụng web tính toán và luận giải đa hệ (**Tử Vi Nam Phái · Tử Vi Đẩu Số Toàn Thư · Tứ Trụ Bát Tự Định Lượng · Chu Dịch Lục Hào**) xây dựng trên **kiến trúc React + TypeScript + Vite SPA kết hợp Vercel Serverless Functions phi trạng thái (`/api/*`), không cơ sở dữ liệu và không lưu trữ dữ liệu cá nhân (stateless, zero-database, zero-retention)**. Giao diện frontend (`apps/web/src/lib/apiClient.ts`) gọi các endpoint phi trạng thái `/api/chart/bundle`, `/api/expert/ask`, `/api/hop-ban`, `/api/rectification/{init,step}`, `/api/calendar/convert`, `/api/locations`, `/api/thien-thoi` và `/api/agent` — mọi phép tính chạy tức thời trong bộ nhớ, không cần đăng nhập và không ghi nhật ký hồ sơ sinh thần.

---

## English TL;DR

- **What it is:** A 100% free, MIT-licensed, non-superstitious Vietnamese Eastern Astrology & Astronomical Ephemeris web app (**[vanmenh-tuvi.vercel.app](https://vanmenh-tuvi.vercel.app)**) and machine-readable AI-agent oracle backed by **NASA JPL `DE440s`** (`73,414` days, `1900–2100`, `58,904 B`).
- **Architecture:** Mobile-first paper UI (Sơn Mài & Hoàng Giấy themes; React/Vite SPA) backed by stateless, zero-retention Vercel Serverless `/api/*` endpoints (no database, no login, no stored birth profiles).
- **Core Capabilities:**
  - **Chuyên Gia 6 Chương (`ExpertHandbookTab`) & Dòng Thời Gian 10 Đại Vận (100 Năm):** 6-chapter structured life reading plus interactive 10-decade *Đại Vận* scrubber dynamically shifting `ĐV.Mệnh` & `ĐV.Tứ Hóa` overlays on the 12-palace grid.
  - **Hỏi Chuyên Gia (`ExpertQaTab`):** 7-topic deterministic chart Q&A (`career`, `wealth`, `relationships`, `property`, `health`, `children`, `year`).
  - **Hợp bàn 2 lá số 3 chế độ (`HopBanModal` · `POST /api/hop-ban`):** 2-chart synastry across Marriage (*Hôn nhân*), Partnership (*Đối tác làm ăn*), and Parent–Child (*Cha mẹ – Con cái*).
  - **Nhật ký Gieo Quẻ Lục Hào (`LiuyaoJournalPanel`):** Local-only (`localStorage` + schema-validated JSON export/import) empirical outcome journal for 1–3 month follow-up.
  - **Định Bàn Bayes (`96`-question age-stratified bank):** Blind birth-hour rectification across `<25`, `25–40`, `>40` cohorts with `0%` Earthly Branch leakage across the 12 candidate charts of a birthday.
- **Engine Ecosystem:** Powered by the open-source **[`sovana-lab/sovana`](https://github.com/sovana-lab/sovana)** engine and **[`sovana-lab/tuvi-master`](https://github.com/sovana-lab/tuvi-master)** umbrella monorepo.

---

## Tính năng Nổi bật (Current Shipped Capabilities)

1. **Giao diện Giấy Đọc Di động (Mobile-First Paper UI) & Chuyên Gia 6 Chương:**
   - Thiết kế tối ưu cho điện thoại (Zalo WebView, Safari, Chrome `375px`) và màn hình rộng (`1440px`) với hai chế độ **Hoàng Giấy** (sắc phong ban ngày) và **Sơn Mài Đêm**, hỗ trợ WCAG 2.1 AA và chế độ in ấn lưu trữ.
   - **Chuyên Gia 6 Chương & Lộ Trình 10 Đại Vận 100 Năm:** Tóm lược 6 chương trọng tâm (*Cốt Cách & Bản Mệnh · Công Danh · Tài Lộc & Điền Trạch · Tình Duyên & Con Cái · Sức Khỏe · Bản Đồ 10 Đại Vận 100 năm*) cùng thanh trượt tương tác bật/tắt `ĐV.Mệnh` & `ĐV.Tứ Hóa` trực tiếp trên bản đồ 12 cung, kèm nguồn cổ thư công cộng minh bạch và tỷ lệ hiếm thực nghiệm trên `100.000` lá số.
   - **Hỏi Chuyên Gia 7 Chủ Đề:** Đặt câu hỏi theo lá số cho công danh, tài chính, tình cảm, nhà đất, sức khỏe, con cái, và vận năm.
   - **Hợp bàn 2 Lá Số 3 Chế Độ:** Đối chiếu 2 lá số theo chế độ *Hôn nhân*, *Đối tác làm ăn* và *Cha mẹ – Con cái* với phân tích 8 mạch Phi Tứ Hóa giao thoa và Bát Tự bổ trợ Hỷ Dụng Thần.

2. **Lịch pháp Thiên văn & Địa danh Lịch sử Việt Nam (`packages/geo-time` · `/api/locations` · `/api/calendar/convert`):**
   - Bảng lịch thiên văn nhị phân `ephemeris_1900_2100.bin` (`58.904 B` / `58,9 KB`) biên dịch ngoại tuyến từ **NASA JPL `DE440s`** cho toàn bộ `73.414` ngày (`1900–2100`).
   - Quy đổi hai chiều **Âm lịch ⇄ Dương lịch** (tự động phát hiện Tháng Nhuận, kiểm chứng khứ hồi `146.828` phép thử không lệch ngày) và đối chiếu `2.874` ngày chênh lệch Sóc Vọng Việt Nam `UTC+7` (**Quyết định `121-CP`**) so với Bắc Kinh `UTC+8` (`1968`, `1985`, `2007`, `2030`).
   - Tra cứu địa danh lưỡng thời gian Việt Nam (**63 tỉnh cũ / `696` quận huyện cũ ↔ 34 tỉnh thành theo Nghị quyết `202/2025/QH15`**, cùng `26` biệt danh lịch sử & `24` đơn vị đặc thù/hải đảo), áp dụng lịch sử múi giờ Bắc/Nam (`1945 UTC+9`, `1960–1975` miền Bắc `UTC+7` / miền Nam `UTC+8`), **Giờ Mặt Trời Thật** Jean Meeus và góc phương vị WGS-84 Vincenty.

3. **Nhân An Sao Tất Định & Định Bàn Bayes Mù (`packages/kernel` · `packages/solver`):**
   - An đầy đủ **`105` sao bản mệnh** Tử Vi Nam Phái (`14` chính tinh + `91` phụ tinh / vòng sao / sát tinh) cùng **`9` Lưu Động Tinh**, `4` Lưu Niên Tứ Hóa và `12` Nguyệt Hạn Âm lịch (`105` sao bản mệnh trong `nam-phai`; `104` sao bản mệnh trong `toan-thu`), tách biệt silo không pha tạp.
   - **Gieo Quẻ Hỏi Việc & Nhật Ký Nghiệm Lý Cục Bộ:** Mai Hoa Dịch Số & Lục Hào Nạp Giáp tách biệt hoàn toàn khỏi giờ sinh mệnh chủ, hỗ trợ lưu lịch sử quẻ và ghi chú nghiệm lý 1–3 tháng tại `localStorage` kèm xuất/nhập JSON có kiểm duyệt an toàn.
   - **Định Bàn Bayes Mù:** Ngân hàng `96` câu hỏi đơn biến phân tầng theo nhóm tuổi (`<25`, `25–40`, `>40`; `0%` lộ tên Địa chi) chấm xác suất Shannon-entropy trên **12 lá số ứng viên thực tế** của ngày sinh.

4. **Kho Tri Thức Cổ Thư Kiểm Chứng & Xuất Ấn Bản Retina (`kb` · `RetinaPosterModal`):**
   - `@vanmenh/kb` gồm `1.683` quy tắc luận giải phủ đủ 12 cung phân mảnh lazy-load (`15` chunks `< 260 KB`), đính kèm nguyên văn chữ Hán, phiên âm Hán–Việt và `100%` tỷ lệ hiếm thực nghiệm hiệu chuẩn trên `100.000` lá số.
   - Xuất ảnh **Lá Số 12 Cung Truyền Thống** và **Bản Đồ Địa Hình & Tứ Trụ** độ phân giải Retina `3200×2400 px` (`.PNG` & `.SVG`), hỗ trợ chia sẻ qua liên kết `#hash` không lưu server với tùy chọn **ẩn họ tên & ngày sinh gốc**.

---

## AI Agent & Developer Surfaces

Vận Mệnh exposes both an HTTP JSON/Markdown oracle for web agents and a local stdio MCP server via SOVANA:

| Surface | URL / Command | Purpose |
|---|---|---|
| **Agent Oracle API** | `GET /api/agent` · `POST https://vanmenh-tuvi.vercel.app/api/agent` | Zero-auth, stateless JSON (~3–5 KB) or Markdown (`format: "markdown"` / `Accept: text/markdown`) for `action` in `["chart", "synastry", "iching", "ask"]` (25 req/min per IP, SHA-256 verification digest) |
| **Agent Skill Blueprint** | [`https://vanmenh-tuvi.vercel.app/skill.md`](./apps/web/public/skill.md) | Copy-paste YAML skill specification and `curl` schemas for autonomous agents |
| **LLMs Directory** | [`https://vanmenh-tuvi.vercel.app/llms.txt`](./apps/web/public/llms.txt) | Machine-readable index of oracle capabilities, agent endpoints, and human web UI |
| **Local MCP Server** | `npx -y sovana-mcp@0.2.4` | Zero-dependency stdio JSON-RPC 2.0 server from [`sovana-lab/sovana`](https://github.com/sovana-lab/sovana) exposing 7 deterministic tools *(note: Python `sovana` PyPI distribution is pending — use `npx -y sovana-mcp@0.2.4` or local workspace install)* |

### Serverless API Endpoints (`/api/*`)

All endpoints run in stateless Vercel Functions (`apiClient.ts`) with zero DB persistence:
- `GET /api/health` · `GET /api/thien-thoi` · `GET /api/locations`
- `POST /api/calendar/convert` · `POST /api/chart/bundle` · `POST /api/expert/ask`
- `POST /api/rectification/init` · `POST /api/rectification/step` · `POST /api/hop-ban` · `POST /api/trach-nhat`
- `GET /api/agent` · `POST /api/agent`

---

## Cấu trúc Monorepo (`pnpm` Workspaces)

```text
vanmenh/
├── api/                     # Stateless Vercel Serverless Functions (/api/* & /api/agent)
├── packages/
│   ├── geo-time/            # Lịch pháp thiên văn JPL DE440s, địa danh VN & Giờ Mặt Trời Thật
│   ├── kernel/              # Nhân an sao Tử Vi (Nam Phái & Toàn Thư), Tứ Trụ Bát Tự & Lục Hào
│   └── solver/              # Bộ suy diễn đồ thị DAG & Định bàn Bayes 12 lá số ứng viên
├── specs/                   # Dữ liệu nhị phân ephemeris, GIS Việt Nam & đặc tả cổ thư JSON
├── kb/                      # Kho 1.683 quy tắc luận giải 12 cung phân mảnh lazy-load (@vanmenh/kb)
├── rectification-bank/      # Ngân hàng 96 câu hỏi Định bàn Bayes theo nhóm tuổi (@vanmenh/rectification-bank)
└── apps/
    └── web/                 # Ứng dụng Web React + TypeScript + Vite (@vanmenh/web)
```

---

## Khởi chạy & Kiểm thử Cục bộ

Yêu cầu **Node.js >= 22** và **pnpm >= 10**:

```bash
pnpm install --frozen-lockfile
pnpm run validate:data    # Kiểm định 1.683 quy tắc KB & 96 câu hỏi Định Bàn
pnpm run dev              # Chạy máy chủ phát triển tại http://localhost:5173
pnpm run typecheck        # Kiểm tra kiểu TypeScript trên API & toàn bộ workspace
pnpm run test             # Chạy unit, differential & server tests (Vitest)
pnpm run build            # Đóng gói tĩnh vào apps/web/dist (cổng entry chunk < 280 KB, 0 .map)
pnpm run test:e2e         # Chạy kiểm thử trình duyệt thật Playwright + Axe WCAG 2.1 AA
```

---

## Community, Contributing & Support

- **Contributing Guide:** [CONTRIBUTING.md](./CONTRIBUTING.md)
- **Code of Conduct:** [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- **Community Discussions:** [`sovana-lab/tuvi-master` Discussions](https://github.com/sovana-lab/tuvi-master/discussions)
- **Author:** Nguyễn Thanh Thế ([Sovana Lab](https://github.com/sovana-lab))

---

## Giấy phép & Ghi công

Mã nguồn phát hành theo giấy phép **MIT** ([LICENSE](./LICENSE)). Chi tiết nguồn dữ liệu thiên văn, địa giới hành chính và các bộ kinh điển phạm vi công cộng được liệt kê đầy đủ tại [CREDITS.md](./CREDITS.md).
