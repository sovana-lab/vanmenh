# VẬN MỆNH — Đường vân của Thời gian & Tọa độ

<p>
  <a href="https://vanmenh-tuvi.vercel.app"><img src="https://img.shields.io/badge/Live%20App-vanmenh--tuvi.vercel.app-D9381E.svg" alt="Live App" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--only-blue.svg" alt="AGPL-3.0-only License" /></a>
  <a href="./TRADEMARK.md"><img src="https://img.shields.io/badge/trademark-V%E1%BA%ACN%20M%E1%BB%86NH%E2%84%A2-D9381E.svg" alt="Trademark Policy" /></a>
  <a href="https://www.npmjs.com/package/sovana-mcp"><img src="https://img.shields.io/npm/v/sovana-mcp?color=10B981&label=npm%20sovana-mcp" alt="npm sovana-mcp" /></a>
  <a href="https://github.com/sovana-lab/vanmenh/actions/workflows/ci.yml"><img src="https://github.com/sovana-lab/vanmenh/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://mcptry.com/servers/io.github.sovana-lab/vanmenh"><img src="https://mcptry.com/badge/io.github.sovana-lab/vanmenh" alt="mcptry" /></a>
</p>

> **Dự án Mã nguồn mở Cộng đồng 100% Miễn phí (AGPL-3.0-only · Trademark Protected)** — tác giả **Nguyễn Thanh Thế ([Sovana Lab](https://github.com/sovana-lab))**. Không quảng cáo, không paywall, không thu phí. Mọi bản fork hoặc dịch vụ SaaS phái sinh bắt buộc công khai mã nguồn theo [AGPL-3.0](./LICENSE) và tuân thủ [Chính sách Nhãn hiệu](./TRADEMARK.md) (hoặc xin cấp [Giấy phép Thương mại](./NOTICE)).

<p align="center">
  <a href="https://www.youtube.com/watch?v=or415NS4cik" title="Xem video giới thiệu tổng quan 60 giây hệ sinh thái SOVANA × VẬN MỆNH trên YouTube">
    <img src="https://img.youtube.com/vi/or415NS4cik/maxresdefault.jpg" alt="Video giới thiệu hệ sinh thái SOVANA × VẬN MỆNH trên YouTube" width="780" />
  </a>
  <br />
  <sub>▶ <strong>Video giới thiệu tổng quan 60 giây:</strong> <a href="https://www.youtube.com/watch?v=or415NS4cik">Xem trên YouTube</a></sub>
</p>

**VẬN MỆNH** là ứng dụng web tính toán và luận giải đa hệ (**Tử Vi Nam Phái · Tử Vi Đẩu Số Toàn Thư · Tử Vi Bắc Phái Phi Tinh · Tứ Trụ Bát Tự Định Lượng · Chu Dịch Lục Hào · Trạch Nhật**) xây dựng trên **kiến trúc React + TypeScript + Vite SPA (Offline-First PWA) kết hợp Vercel Serverless Functions phi trạng thái (`/api/*`), không cơ sở dữ liệu và không lưu trữ dữ liệu cá nhân (stateless, zero-database, zero-retention)**. Backend compute được hợp nhất qua [`api/_lib/wasmDispatch.ts`](./api/_lib/wasmDispatch.ts) gọi trực tiếp bộ nhân Rust/WASM clean-room từ [`sovana-lab/sovana`](https://github.com/sovana-lab/sovana) (`vendor/sovana-geo-time-0.7.0.tgz`, `vendor/sovana-kernel-0.7.0.tgz`, `vendor/sovana-solver-0.7.0.tgz`).

---

## English TL;DR

- **What it is:** A 100% free, `AGPL-3.0-only`-licensed (commercial dual-license available), non-superstitious Vietnamese Eastern Astrology & Astronomical Ephemeris web app (**[vanmenh-tuvi.vercel.app](https://vanmenh-tuvi.vercel.app)**) and machine-readable AI-agent oracle backed by **NASA JPL `DE440s`** (`73,414` days, `1900–2100`, `58,904 B`).
- **Clean-Room Engine Architecture:** All core calendar, ephemeris, Vietnam 63↔34 GIS, Zi Wei / BaZi / Liu Yao / QiMen calculations, and backend dispatch run deterministically via [`sovana-lab/sovana`](https://github.com/sovana-lab/sovana) vendored tarballs (`vendor/sovana-geo-time-0.7.0.tgz`, `vendor/sovana-kernel-0.7.0.tgz`, `vendor/sovana-solver-0.7.0.tgz`) and [`api/_lib/wasmDispatch.ts`](./api/_lib/wasmDispatch.ts) — zero database, zero login, zero retention.
- **Core Capabilities:**
  - **Chuyên Gia 6 Chương (`ExpertHandbookTab`) & Dòng Thời Gian 10 Đại Vận (100 Năm):** 6-chapter structured life reading plus interactive 10-decade *Đại Vận* scrubber dynamically shifting `ĐV.Mệnh` & `ĐV.Tứ Hóa` overlays on the 12-palace grid.
  - **Hỏi Chuyên Gia (`ExpertQaTab`):** 7-topic deterministic chart Q&A (`career`, `wealth`, `relationships`, `property`, `health`, `children`, `year`).
  - **Hợp bàn 2 lá số 3 chế độ (`HopBanModal` · `POST /api/hop-ban`):** 2-chart synastry across Marriage (*Hôn nhân*), Partnership (*Đối tác làm ăn*), and Parent–Child (*Cha mẹ – Con cái*).
  - **Nhật ký Gieo Quẻ Lục Hào (`LiuyaoJournalPanel`):** Local-only (`localStorage` + schema-validated JSON export/import) empirical outcome journal for 1–3 month follow-up.
  - **Định Bàn Bayes (`96`-question age-stratified bank):** Blind birth-hour rectification across `<25`, `25–40`, `>40` cohorts with `0%` Earthly Branch leakage across the 12 candidate charts of a birthday.

---

## Tính năng Nổi bật (Current Shipped Capabilities)

1. **Giao diện Giấy Đọc Di động (Offline-First PWA Paper UI) & Chuyên Gia 6 Chương:**
   - Thiết kế tối ưu cho điện thoại (Zalo WebView, Safari, Chrome `375px`) và màn hình rộng (`1440px`) với hai chế độ **Hoàng Giấy** (sắc phong ban ngày) và **Sơn Mài Đêm**, hỗ trợ cài đặt **PWA ngoại tuyến** (`/manifest.webmanifest`, `/sw.js`), điều hướng bàn phím WAI-ARIA APG, WCAG 2.1 AA và **in ấn lưu trữ PDF đa trang chuẩn A4** (đồng thời in Lá Số 12 Cung 4×4, Bảng Tứ Trụ Bát Tự và 6 Chương Chuyên Gia).
   - **Chuyên Gia 6 Chương & Lộ Trình 10 Đại Vận 100 Năm:** Tóm lược 6 chương trọng tâm (*Cốt Cách & Bản Mệnh · Công Danh · Tài Lộc & Điền Trạch · Tình Duyên & Con Cái · Sức Khỏe · Bản Đồ 10 Đại Vận 100 năm*) cùng thanh trượt tương tác bật/tắt `ĐV.Mệnh` & `ĐV.Tứ Hóa` trực tiếp trên bản đồ 12 cung, kèm nguồn cổ thư công cộng minh bạch và tỷ lệ hiếm thực nghiệm trên `100.000` lá số.
   - **Hỏi Chuyên Gia 7 Chủ Đề & Hợp Bàn 2 Lá Số:** Đặt câu hỏi theo lá số cho 7 chủ đề, và đối chiếu 2 lá số theo chế độ *Hôn nhân*, *Đối tác làm ăn*, *Cha mẹ – Con cái* với 8 mạch Phi Tứ Hóa giao thoa và Bát Tự bổ trợ Dụng Thần.

2. **Lịch pháp Thiên văn & Địa danh Lịch sử Việt Nam (`sovana-geo-time@0.7.0` · `/api/locations` · `/api/calendar/convert` · `/api/trach-nhat`):**
   - Bảng lịch thiên văn nhị phân `ephemeris_1900_2100.bin` (`58.904 B` / `58,9 KB`) biên dịch ngoại tuyến từ **NASA JPL `DE440s`** cho toàn bộ `73.414` ngày (`1900–2100`).
   - Quy đổi hai chiều **Âm lịch ⇄ Dương lịch** (tự động phát hiện Tháng Nhuận, kiểm chứng khứ hồi `146.828` phép thử không lệch ngày) và đối chiếu `2.874` ngày chênh lệch Sóc Vọng Việt Nam `UTC+7` (**Quyết định `121-CP`**) so với Bắc Kinh `UTC+8` (`1968`, `1985`, `2007`, `2030`).
   - Tra cứu địa danh lưỡng thời gian Việt Nam (**63 tỉnh cũ / `696` quận huyện cũ ↔ 34 tỉnh thành theo Nghị quyết `202/2025/QH15`**, cùng `26` biệt danh lịch sử & `24` đơn vị đặc thù/hải đảo), áp dụng lịch sử múi giờ Bắc/Nam (`1945 UTC+9`, `1960–1975` miền Bắc `UTC+7` / miền Nam `UTC+8`), **Giờ Mặt Trời Thật** Jean Meeus và góc phương vị WGS-84 Vincenty.

3. **Nhân An Sao Tất Định & Định Bàn Bayes Mù (`sovana-kernel@0.7.0` · `sovana-solver@0.7.0` · `wasmDispatch.ts`):**
   - An đầy đủ **`105` sao bản mệnh** trong `nam-phai` và `toan-thu` (`14` chính tinh + `91` phụ tinh / vòng sao / sát tinh) và **`104` sao bản mệnh** trong `bac-phai-phi-tinh` (12×12 Phi Cung Tứ Hóa, Tự Hóa Ly Tâm/Hướng Tâm, Lai Nhân Cung, 6 biến thể Tứ Hóa Canh) cùng **`9` Lưu Động Tinh**, `4` Lưu Niên Tứ Hóa và `12` Nguyệt Hạn Âm lịch, tách biệt silo không pha tạp.
   - **Tứ Trụ Bát Tự Chuyên Sâu & Lục Hào Tăng San Bốc Dịch:** 10 Đại Vận (100 năm), Lưu Niên/Lưu Nguyệt, Hợp–Xung–Hình–Hại–Phá, tổng hợp Dụng Thần (`dungThanSynthesis`), hệ quy chiếu Dụng/Nguyên/Kỵ/Cừu Thần Lục Hào cùng nhật ký nghiệm lý 1–3 tháng tại `localStorage` kèm xuất/nhập JSON an toàn.
   - **Định Bàn Bayes Mù:** Ngân hàng `96` câu hỏi đơn biến phân tầng theo nhóm tuổi (`<25`, `25–40`, `>40`; `0%` lộ tên Địa chi) chấm xác suất Shannon-entropy trên **12 lá số ứng viên thực tế** của ngày sinh.

4. **Kho Tri Thức Cổ Thư Kiểm Chứng & Xuất Ấn Bản Retina (`kb` · `RetinaPosterModal`):**
   - `@vanmenh/kb` gồm `1.863` quy tắc luận giải phủ đủ 12 cung phân mảnh lazy-load (`18` chunks `< 200 KB`), đính kèm nguyên văn chữ Hán, phiên âm Hán–Việt và `100%` tỷ lệ hiếm thực nghiệm hiệu chuẩn trên `100.000` lá số.
   - Xuất ảnh **Lá Số 12 Cung Truyền Thống** và **Bản Đồ Địa Hình & Tứ Trụ** độ phân giải Retina `3200×2400 px` (`.PNG` & `.SVG`), hỗ trợ chia sẻ qua liên kết `#hash` không lưu server với tùy chọn **ẩn họ tên & ngày sinh gốc**.

---

## AI Agent & Developer Surfaces

Vận Mệnh exposes both an HTTP JSON/Markdown oracle + Remote MCP endpoint for web agents and a local stdio MCP server via SOVANA:

| Surface | URL / Command | Purpose |
|---|---|---|
| **Antigravity Plugin** | `agy plugin install https://github.com/sovana-lab/vanmenh/tree/main/plugins/vanmenh` | Official zero-install Antigravity plugin (`plugins/vanmenh/`) bundling the 17-tool Remote MCP server, skill workflow, and zero-hallucination rules (`agy plugin validate --strict` clean) |
| **Remote MCP Endpoint** | `POST https://vanmenh-tuvi.vercel.app/api/mcp` | Stateless Streamable HTTP MCP (`2025-06-18`) exposing 17 deterministic tools via `sovana-vanmenh-mcp@2.0.1` (zero auth, zero PII retention; `server.json` live on Official MCP Registry) |
| **Agent Oracle API** | `GET /api/agent` · `POST https://vanmenh-tuvi.vercel.app/api/agent` | Zero-auth, stateless JSON (~3–5 KB) or Markdown (`format: "markdown"` / `Accept: text/markdown`) for `action` in `["chart", "synastry", "iching", "ask"]` (25 req/min per IP, SHA-256 verification digest) |
| **Agent Skill Blueprint** | [`https://vanmenh-tuvi.vercel.app/skill.md`](./apps/web/public/skill.md) | Copy-paste YAML skill specification and client configs for Claude, Cursor, VS Code, ChatGPT, and Antigravity |
| **LLMs Directory & Full Context** | [`/llms.txt`](./apps/web/public/llms.txt) · `/llms-full.txt` | Machine-readable concise index & complete GEO markdown compendium for AI search engines and agents |
| **Local MCP Server** | `npx -y sovana-mcp` | Zero-dependency stdio JSON-RPC 2.0 server (16 offline tools) from [`sovana-lab/sovana`](https://github.com/sovana-lab/sovana) |

### Serverless API Endpoints (`/api/*`)

All endpoints run in stateless Vercel Functions (`api/_lib/wasmDispatch.ts` + vendored `sovana-geo-time@0.7.0`, `sovana-kernel@0.7.0`, `sovana-solver@0.7.0`) with zero DB persistence:
- `GET /api/health` · `GET /api/thien-thoi` · `GET /api/locations`
- `POST /api/calendar/convert` · `POST /api/chart/bundle` · `POST /api/expert/ask` · `POST /api/expert/deep-read`
- `POST /api/rectification/init` · `POST /api/rectification/step` · `POST /api/hop-ban` · `POST /api/trach-nhat` · `POST /api/feedback`
- `GET /api/agent` · `POST /api/agent` · `POST /api/mcp`

---

## Cấu trúc Monorepo (`pnpm` Workspaces)

```text
vanmenh/
├── api/                     # Stateless Vercel Serverless Functions (/api/*, /api/agent, /api/mcp) & wasmDispatch.ts
├── apps/
│   └── web/                 # Ứng dụng Web React + TypeScript + Vite Offline-First PWA (@vanmenh/web)
├── design-system/           # Design tokens & quy chuẩn thị giác Hoàng Giấy / Sơn Mài
├── kb/                      # Kho 1.863 quy tắc luận giải 12 cung phân mảnh lazy-load (@vanmenh/kb)
├── rectification-bank/      # Ngân hàng 96 câu hỏi Định bàn Bayes theo nhóm tuổi (@vanmenh/rectification-bank)
├── scripts/                 # Công cụ kiểm định guardrails, calibration & benchmark helpers
├── specs/                   # Dữ liệu cổ thư công cộng & đặc tả JSON tham chiếu biên dịch KB
├── tests/                   # Unit, differential, server, benchmark & golden test suites
├── vendor/                  # Tarballs clean-room từ sovana-lab/sovana (geo-time, kernel, solver @0.7.0)
└── workers/                 # Cloudflare AI Worker (vanmenh-ai) cho tổng hợp & TTS tùy chọn
```

---

## Self-Hosting & Local Verification

Requires **Node.js >= 22** and **pnpm >= 10** (`pnpm@10.33.0`). Runs completely offline/locally without any cloud credentials:

```bash
pnpm install --frozen-lockfile
# Optional: copy .env.example to .env.local only if enabling Redis rate-limiting, Turnstile, Gemini, or feedback forwarding
cp .env.example .env.local
pnpm run dev
```

### Theo dõi tiến độ dự án (local)

Chạy `pnpm run project:live`, rồi mở <http://127.0.0.1:4381/>. Khi tab hiển thị,
Git, bảng việc và kết quả kiểm thử cập nhật khoảng mỗi 2 giây. Dịch vụ chỉ chạy
trên máy này, không cần tài khoản, AI hay deploy. Nhấn Ctrl+C trong terminal để dừng.
Để xem không cần dịch vụ, mở [trạng thái](docs/project/STATUS.md) hoặc tệp
`docs/project/dashboard.html`; `pnpm run project:status` tạo bản offline theo HEAD hiện tại.
[Quy trình bàn giao](docs/project/HANDOFF.md) hướng dẫn worktree và các cấp L1–L3.
Dùng Python ≥3.10; nếu lệnh là `python3`, gọi `python3 scripts/project-status.py serve`.

### Verification Commands

| Command | Purpose |
|---|---|
| `pnpm run validate:data` | Validates `@vanmenh/kb` (`1,863` rules across `18` chunks) and `@vanmenh/rectification-bank` (`96` questions) |
| `pnpm run typecheck` | TypeScript strict check across `tsconfig.api.json` and all workspace packages |
| `pnpm run test` | Runs workspace unit tests, differential parity tests (`vitest.differential.config.ts`), and server tests (`vitest.server.config.ts`) |
| `pnpm run build` | Builds `apps/web/dist` production bundle |
| `node -e "import('./apps/web/tests/e2e/tiers/_helpers.mjs').then((m) => m.assertBuiltBundleSecurity())"` | Enforces `< 280,000 B` main JS entry chunk ceiling and zero `.map` / KB / WebGL leaks |
| `pnpm run test:guardrails` | Runs defensive compliance checks against Worker & Remote MCP endpoints (`scripts/verify-ai-mcp-guardrails.mjs`) |
| `pnpm run test:e2e` | Runs real-browser Playwright + `@axe-core/playwright` WCAG 2.1 AA E2E suite |

---

## Lịch Vạn Niên 100 năm (`@vanmenh/kb/almanac` · `GET /api/almanac`)

Bổ sung (2026-12): **kho lịch pháp dân gian 100 năm** trích xuất offline từ cơ sở dữ liệu của
ứng dụng *Lịch Vạn Niên 2027* (`com.hdviet.lichvannien.tuvi209` v1.5.3.3) và đưa vào dùng
chung cho toàn hệ sinh thái — miễn phí, không gate, không tài khoản:

- **36.525 ngày** (`01/01/1930 → 31/12/2029`): âm lịch, can chi ngày/tháng/năm, hoàng đạo,
  giờ hoàng/hắc đạo, hướng xuất hành, tuổi xung khắc, sao tốt/xấu, nên/không nên làm
  (`kb/almanac/data/days/<năm>.json`, lazy theo năm).
- **95 văn khấn** (11 nhóm lễ tiết), **16 ngày lễ âm lịch** kèm ý nghĩa, **120 tuổi** thơ
  *Tử Vi trọn đời* + màu/số/hoa may mắn, **9 sao** mô tả/giải hạn, **16 hồ sơ MBTI** + 40/70
  câu hỏi, **24 bói phương Đông** + **24 bói tay**, **4.035 danh ngôn**, 30 ngày kỷ niệm cố
  định, 63 tỉnh/thành.
- API mới, nhúng vào `api/calendar/convert.ts` (nhánh `GET`) nên **không tăng số serverless
  function** (giữ ngân sách ≤ 12):

| Truy vấn | Trả về |
|---|---|
| `GET /api/almanac?date=2026-02-17` | lịch ngày đầy đủ + lễ âm lịch/sự kiện dương lịch trùng ngày |
| `GET /api/almanac?action=van-khan&id=LTND1` | thân bài văn khấn |
| `GET /api/almanac?action=tuvi-tron-doi&year=1990&gender=1` | thơ tuổi + may mắn |
| `GET /api/almanac?action=mbti&type=INTJ` | hồ sơ MBTI |
| `GET /api/almanac?action=meta` | khoảng năm + danh sách action |

Type + tra cứu thuần: `import { canChiForYear, findTuviTronDoi } from '@vanmenh/kb/almanac'`.
Trích xuất lại: `python tools/lvn-extract/extract_lvn.py --apk <apk> --out kb/almanac/data`;
kiểm tra: `pnpm run almanac:validate` + `tests/server/almanac.test.ts`.
Chi tiết: [`kb/almanac/README.md`](./kb/almanac/README.md).

---

## Community, Governance & Support

- **Contributing Guide:** [CONTRIBUTING.md](./CONTRIBUTING.md)
- **Code of Conduct:** [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- **Security Policy:** [SECURITY.md](./SECURITY.md)
- **Agent & Repo Governance:** [AGENTS.md](./AGENTS.md)
- **Community Discussions:** [`sovana-lab/vanmenh` Discussions](https://github.com/sovana-lab/vanmenh/discussions)
- **Author:** Nguyễn Thanh Thế ([Sovana Lab](https://github.com/sovana-lab))

---

## Giấy phép, Nhãn hiệu & Ghi công

- **Giấy phép Mã nguồn mở (`AGPL-3.0-only`):** Phát hành theo **[GNU Affero General Public License v3.0](./LICENSE)**. Bất kỳ cá nhân/tổ chức nào triển khai hoặc chỉnh sửa để vận hành dịch vụ web/API/SaaS (kể cả thu phí) đều bắt buộc cung cấp đầy đủ mã nguồn tương ứng theo Điều 13 AGPL-3.0.
- **Giấy phép Thương mại (Dual-Licensing):** Nếu cần nhúng, white-label hoặc triển khai đóng nguồn cho sản phẩm thương mại, vui lòng liên hệ **Sovana Lab** theo [NOTICE](./NOTICE).
- **Bảo hộ Nhãn hiệu (`Trademark`):** Tên gọi **VẬN MỆNH™**, **SOVANA™**, **Sovana Lab™** và bộ nhận diện tại `brand/` không nằm trong quyền cấp phép của AGPL-3.0; xem đầy đủ tại [TRADEMARK.md](./TRADEMARK.md).
- **Ghi công & Nguồn gốc (Clean-Room):** Chi tiết nguồn dữ liệu thiên văn, địa giới hành chính, kinh điển phạm vi công cộng và cam kết loại trừ `CC BY-NC-SA 4.0` được liệt kê đầy đủ tại [CREDITS.md](./CREDITS.md).
