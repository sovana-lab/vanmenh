# Vận Mệnh v2 — Nền tảng Remote MCP Chuẩn `2025-06-18`, Công cụ Đào sâu Không Mất Dữ liệu & Tự Phát Hiện (Design Doc B: `PR B`)

*   **Author:** Nguyễn Thanh Thế (`@nguyenthanhthe`)
*   **Status:** Proposed
*   **Date:** 2026-12-16
*   **Related Docs:** Design Doc A (`docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md`) · `docs/architecture/ADR-001-reading-and-mcp-contracts.md`

--------------------------------------------------------------------------------

## Overview

Vận Mệnh đã mở endpoint Remote MCP công khai tại `/api/mcp` (qua `api/agent.ts` → `api/_lib/mcpRemote.ts`), sử dụng chung lõi tính toán tất định Rust/WASM (`sovana-geo-time`, `sovana-kernel`, `sovana-solver`) và bộ quy tắc *Tử Vi Đẩu Số Tân Biên* + *Tử Bình Chân Thuyên* / *Cùng Thông Bảo Giám* với ứng dụng Web. Tuy vậy, triển khai Remote MCP hiện tại chưa đáp ứng kỳ vọng cho các AI agents bên ngoài (Claude, ChatGPT Custom Connectors, Cursor, VS Code, Antigravity):

*   Danh sách 12 công cụ (`REMOTE_MCP_TOOLS`) đang bị đóng cứng bên trong gói Rust WASM đóng sẵn (`vendor/sovana-geo-time-0.7.0.tgz`), không thể nâng cấp schema nếu không biên dịch lại tarball.
*   Kết quả `cast_ziwei_bazi_chart` cắt cụt `< 12 KB` làm mất ~91 phụ tinh, toàn bộ 10 Đại Hạn, 100% Bắc Phái Phi Tinh, Bát Tự Đại Vận và xén lời luận xuống 56–72 ký tự kèm mã quy tắc không tra cứu được.
*   Giao thức vẫn kẹt ở `2025-03-26`, sai phản hồi HTTP cho `GET` `Accept: text/event-stream`, thiếu `outputSchema`, thiếu MCP `Resources` và `Prompts`, trộn 3 định dạng ngày sinh không tương thích, rơi trường `silo` ở `analyze_hop_ban_synastry`, mất văn Chu Dịch ở `cast_liuyao_iching`, và hoàn toàn "tàng hình" trên `llms.txt`, `skill.md` và `/agents`.

Tài liệu thiết kế này (Design Doc B) đặc tả **`PR B`** (dùng chung hợp đồng `ADR-001` từ Design Doc A, giữ nguyên trần `<= 12` Vercel serverless functions và không sửa gói Rust WASM).

## The Problem

Kiểm toán trực tiếp `api/agent.ts`, `api/_lib/mcpRemote.ts`, `api/_lib/agentOracle.ts`, `apps/web/public/llms.txt`, `apps/web/public/sw.js` và `vercel.json` cho thấy 6 rào cản gốc:

1.  **Schema công cụ bị khóa cứng trong Rust WASM:** `api/_lib/mcpRemote.ts:77` tải `REMOTE_MCP_TOOLS` từ `vanmenhWasm("mcp.remoteToolsJson", {})`. Mọi cải tiến mô tả, `inputSchema`, `outputSchema` hoặc công cụ mới đều bị chặn nếu không tách thanh ghi sang TypeScript.
2.  **Mất dữ liệu nghiêm trọng & chạy chậm thừa tải:** `cast_ziwei_bazi_chart` đi qua `computeServerChartBundle` (chạy toàn bộ DAG 1.863 luật cũ), cố định `timeMode: 'civil'` dù tài liệu quảng cáo Giờ Mặt Trời Thật, rồi cắt bỏ ~91 phụ tinh, 10 Đại Hạn, Bắc Phái Phi Tinh và Bát Tự Đại Vận; không có công cụ đào sâu để agent lấy lại phần bị cắt.
3.  **Lệch chuẩn Streamable HTTP `2025-06-18` & lỗi nghiệp vụ ở 3 công cụ hiện hữu:**
    *   `GET /api/mcp` trả `200` JSON ngay cả khi client gửi `Accept: text/event-stream` (theo chuẩn `2025-06-18` server stateless không mở SSE stream phải trả `405`).
    *   Không có đàm phán `MCP-Protocol-Version` (`2025-06-18` / `2025-03-26`), không có `outputSchema`, không có `resources/templates/list` & `resources/read`, không có `prompts/list` & `prompts/get`.
    *   `analyze_hop_ban_synastry` (`mcpRemote.ts:214-221`) đánh rơi tham số `silo`/`school`/`mode`.
    *   `cast_liuyao_iching` không đính kèm văn quẻ/hào Chu Dịch dù `getZhouyiHexagramMap()` đã có sẵn trong `api/_lib/data.ts`.
    *   `cast_vedic_chart` (Jyotish) chưa được mở qua MCP dù `computeWestVedic()` đã sẵn sàng trong `api/_lib/westEngine.ts:444`.
4.  **Ba định dạng đầu vào ngày sinh xung đột nhau:** Nhóm công cụ Đông phương nhận `date/time`, nhóm trực tiếp (`find_auspicious_dates`, `cast_qimen_chart`) nhận `year/month/day/hour/minute`, còn nhóm Tây phương nhận `birth.utcIso` — khiến AI agent thường xuyên gọi lỗi validation ở lượt đầu.
5.  **Lãng phí cold start:** `mcpRemote.ts:707,764` gọi `ensureServerDataReady()` buộc nạp cả `kb/vanmenh_rules.json` (2,51 MB) và `question_bank.json` ngay cả khi agent chỉ tra cứu địa danh (`resolve_vietnam_location`) hoặc đổi lịch (`convert_vietnam_calendar`).
6.  **Tàng hình trước AI agents & rủi ro bảo mật bundle:** `apps/web/public/llms.txt` và `skill.md` hiện chỉ nhắc `/api/agent` và `npx -y sovana-mcp` (0 lần nhắc `/api/mcp`); chưa có `/.well-known/mcp.json` và `/openapi.json`. Khi bổ sung tệp tĩnh JSON dưới `apps/web/public/`, chúng phải được miễn trừ khỏi SPA rewrite ở `vercel.json:22` và Service Worker `apps/web/public/sw.js` (`NON_HTML_DISCOVERY_EXACT` + tăng `CACHE_NAME`), đồng thời không được chứa bất kỳ chuỗi cấm nào của `tests/server/bundle-security.test.ts` (`sovana-kernel`, `sovana-solver`, `sovana-geo-time`, `@vanmenh/kb`, `VM-CT-`, `VM-PT-`).

## Goals

*   **G1 — Tách thanh ghi MCP sang TypeScript & Tuân thủ Streamable HTTP `2025-06-18`:**
    *   Thay `vanmenhWasm("mcp.remoteToolsJson", {})` bằng thanh ghi nguồn sự thật duy nhất tại `api/_lib/mcp/registry.ts` (không chạm tarball WASM).
    *   Hỗ trợ đàm phán `MCP-Protocol-Version` (`2025-06-18` mặc định, tương thích ngược `2025-03-26`), `GET /api/mcp` trả `405` khi `Accept` yêu cầu `text/event-stream` và trả `200` JSON discovery với mọi `GET` thông thường, trả `outputSchema` trong `tools/list`, xuất đồng nhất cả `content[0].text` (Markdown gọn) lẫn `structuredContent` (JSON khớp `outputSchema`), và **không triển khai JSON-RPC batching** (đã bị loại bỏ trong chuẩn `2025-06-18`).
*   **G2 — Thống nhất đầu vào `BirthInputV2` & Bộ công cụ đào sâu gọn ~12 công cụ (không mất dữ liệu):**
    *   Chấp nhận 1 định dạng phẳng thống nhất `BirthInputV2` (từ `ADR-001`, hỗ trợ `time` tùy chọn cho ca thiếu giờ và `timeMode: 'civil' | 'true-solar'` thật) kèm bộ ánh xạ ngược giữ tương thích với cả 3 định dạng cũ (`date/time`, `year/month/day`, `birth.utcIso`).
    *   Giữ phản hồi đầu `cast_ziwei_bazi_chart` gọn `< 8 KB` (không tràn context LLM), đồng thời mở bộ công cụ đào sâu gom lô chạy trực tiếp trên `compileChartIR()` (~5 ms, bỏ qua DAG 1.863 luật cũ):
        1.  `inspect_ziwei_detail`: gom lô truy vấn không mất dữ liệu qua tham số `include: Array<'palace:<ten_cung>' | 'minor_stars' | 'dai_han' | 'phi_tinh' | 'bazi_cycles' | 'compare_schools'>` (khôi phục 100% phụ tinh, 10 Đại Hạn, Bắc Phái Phi Tinh, Bát Tự Đại Vận và so sánh 3 phái trong 1 lần gọi).
        2.  `get_grounded_reading`: trả bài luận có kiểm chứng (`ReadingDocumentV2` / theo chủ đề) kèm trích đoạn nguồn cổ điển đính sẵn, không xén 56–72 ký tự.
        3.  `rectify_birth_hour`: khảo giờ sinh nhiều bước không cần DB bằng HMAC `rectToken` có giới hạn kích thước & thời hạn (`<= 4 KB`, TTL 30 phút, Zero-PII, dựa trên `api/_lib/rectification.ts`).
        4.  `sweep_years`: quét lưu niên nhiều năm giới hạn cứng `<= 12` năm mỗi lần gọi (chống timeout serverless).
        5.  `cast_vedic_chart`: mở Jyotish / Vedic qua `computeWestVedic()` sẵn có trong `api/_lib/westEngine.ts`.
    *   Sửa dứt điểm lỗi rơi `silo`/`school`/`mode` ở `analyze_hop_ban_synastry` và bổ sung quẻ/hào Chu Dịch từ `getZhouyiHexagramMap()` cho `cast_liuyao_iching`.
*   **G3 — MCP Resources tĩnh không PII & MCP Prompts chuẩn:**
    *   Mở `resources/templates/list` và `resources/read` với 2 mẫu URI tĩnh từ `ADR-001`: `vanmenh://excerpts/{id}` và `vanmenh://rules/{id}` (chỉ phục vụ tập trích đoạn & quy tắc đã thẩm định sạch; chặn cứng `II.11.*`, `II.13.3.46`, `III.3.2.16–18`, và **tuyệt đối không phơi `kb/vanmenh_rules.json` thô**).
    *   Mở `prompts/list` và `prompts/get` với 3–4 workflow mẫu chuẩn (`read_full_chart_vi`, `unknown_hour_triage`, `compare_relationship_hopban`, `annual_timing_review`).
*   **G4 — Tự phát hiện đồng nhất có kiểm CI & Quan sát vận hành:**
    *   Cung cấp tệp tĩnh `apps/web/public/.well-known/mcp.json` và `apps/web/public/openapi.json` (miễn trừ ở cả `vercel.json` lẫn `apps/web/public/sw.js` kèm tăng `CACHE_NAME`, và `0` chuỗi cấm theo `bundle-security.test.ts`).
    *   Cập nhật `apps/web/public/llms.txt`, `apps/web/public/skill.md`, `apps/web/public/sitemap.xml` và trang `/agents` (`AgentsGuidePage.tsx` tách 2 lộ trình rõ: *Hosted Remote MCP `/api/mcp` không cần cài đặt* vs *Local Stdio MCP `npx -y sovana-mcp` chạy offline*).
    *   Thêm test CI đối chiếu tên công cụ/URI giữa `api/_lib/mcp/registry.ts` với `.well-known/mcp.json`, `llms.txt`, `skill.md` và `AgentsGuidePage.tsx` (không còn sai lệch tài liệu).
    *   Áp dụng nạp lười từng tệp dữ liệu (`api/_lib/data.ts`) và log JSON không PII kèm `X-Request-Id` (`api/_lib/telemetry.ts`) trên mọi lời gọi JSON-RPC.

## Non-Goals

*   **Không sửa hoặc biên dịch lại các gói Rust WASM** trong `vendor/sovana-*-0.7.0.tgz`.
*   **Không tạo thêm tệp serverless mới trong `api/`:** Toàn bộ `/api/mcp` tiếp tục đi qua `api/agent.ts` (giữ `<= 12` Vercel functions).
*   **Không xây cơ sở dữ liệu, phiên MCP có trạng thái (stateful sessions), OAuth 2.1 hay gói trả phí** trong `PR B` (giữ cơ chế stateless + anonymous / `VANMENH_MCP_API_KEYS` sẵn có; OAuth 2.1 và MCP Apps iframe để sang Phase C).
*   **Không triển khai JSON-RPC batching** (đã bị gỡ khỏi đặc tả MCP `2025-06-18`).
*   **Không đưa ngày/giờ sinh thô vào URI của MCP Resource** và không cấp phát token trạng thái mờ đục cho các công cụ truy vấn thuần túy không trạng thái.

## Open Questions

*(Không có câu hỏi mở chặn thiết kế. Tất cả điểm kỹ thuật đã được khóa trong `concepts_brief.md` và `ADR-001`.)*

## Critical User Journeys (CUJs)

### CUJ 1: AI Agent kết nối `/api/mcp` và đọc đủ lá số không mất phụ tinh hay Đại Hạn
*   **Given:** Một MCP client (Claude, Cursor, VS Code, ChatGPT Custom Connector) gửi `POST /api/mcp` theo chuẩn Streamable HTTP `2025-06-18`.
*   **When:** Client thực hiện `initialize` → `tools/list` → gọi `cast_ziwei_bazi_chart` với `BirthInputV2` (`timeMode: 'true-solar'`) → gọi tiếp 1 lượt `inspect_ziwei_detail` với `include: ["palace:Quan Lộc", "minor_stars", "dai_han", "phi_tinh", "bazi_cycles"]`.
*   **Then:**
    *   `initialize` đàm phán `protocolVersion: '2025-06-18'` và khai báo đủ `tools`, `resources`, `prompts`.
    *   `cast_ziwei_bazi_chart` trả cả Markdown lẫn `structuredContent` khớp `outputSchema`, dung lượng `< 8 KB`, tôn trọng đúng `timeMode: 'true-solar'`.
    *   `inspect_ziwei_detail` chạy trên `compileChartIR()` (~5 ms), trả đầy đủ phụ tinh, 10 Đại Hạn, Bắc Phái Phi Tinh và Bát Tự Đại Vận trong đúng 1 lần gọi (không gây fan-out 429).

### CUJ 2: AI Agent lấy bài luận có kiểm chứng và đọc trích đoạn cổ điển qua MCP Resource
*   **Given:** Agent cần giải thích sâu chương `Nghề nghiệp` và `Tình cảm` có nguồn rõ ràng.
*   **When:** Agent gọi `get_grounded_reading` (với `topics: ["nghe-nghiep", "phu-the"]`), sau đó gọi `resources/read` với URI `vanmenh://excerpts/{id}` hoặc `vanmenh://rules/{id}` trả về từ bài đọc.
*   **Then:**
    *   `get_grounded_reading` trả trọn vẹn câu chữ không bị xén 56–72 ký tự, kèm Bát Tự độc lập và trích đoạn hỗ trợ ngay trong kết quả.
    *   `resources/read` trả nội dung sạch đã thẩm định; mọi yêu cầu truy cập `II.11.*`, `II.13.3.46`, `III.3.2.16–18` hoặc ID lạ đều bị từ chối rõ ràng với lỗi MCP chuẩn.

### CUJ 3: AI Agent xử lý người dùng không biết giờ sinh bằng `rectify_birth_hour` không cần DB
*   **Given:** Người dùng chỉ cung cấp ngày sinh (không có `time`).
*   **When:** Agent gọi `cast_ziwei_bazi_chart` (không có `time`), sau đó gọi `rectify_birth_hour` bước 1 (nhận câu hỏi + HMAC `rectToken`) và bước 2 (gửi câu trả lời + `rectToken`).
*   **Then:**
    *   `cast_ziwei_bazi_chart` trả đúng chế độ bảo toàn 3 trụ (`mode: 'date_only'`), không bịa 12 cung.
    *   `rectify_birth_hour` xác thực HMAC `rectToken` (Zero-PII, `<= 4 KB`, TTL 30 phút), cập nhật xác suất hậu nghiệm và chỉ khóa giờ khi đạt ngưỡng chuẩn từ `api/_lib/rectification.ts`.

### CUJ 4: Lập trình viên hoặc trình thu thập AI tự phát hiện Remote MCP
*   **Given:** Trình duyệt, CLI hoặc AI client kiểm tra `https://vanmenh-tuvi.vercel.app/.well-known/mcp.json`, `/openapi.json`, `/llms.txt`, `/skill.md`, `GET /api/mcp`, hoặc trang `/agents`.
*   **When:** Client gửi `GET` tới các đường dẫn trên (và thử `GET /api/mcp` với `Accept: text/event-stream`).
*   **Then:**
    *   `GET /.well-known/mcp.json` và `/openapi.json` trả `200` `application/json` (không bị SPA rewrite thành `index.html` và không bị Service Worker chặn nhầm), chứa `0` chuỗi cấm của `bundle-security.test.ts`.
    *   `GET /api/mcp` với `Accept: text/event-stream` trả `405 Method Not Allowed`; `GET /api/mcp` thông thường trả `200` JSON mô tả máy chủ đồng nhất với `registry.ts`.
    *   Trang `/agents` hiển thị rõ 2 lộ trình cài đặt (Hosted Remote MCP `/api/mcp` ưu tiên copy-paste 1 dòng vs Local Stdio `npx -y sovana-mcp` chạy offline).

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

```mermaid
flowchart LR
  Client["MCP Client (Claude / Cursor / ChatGPT / VS Code)"]
  Static["Static Discovery (apps/web/public: .well-known/mcp.json, openapi.json, llms.txt, skill.md)"]

  subgraph Vercel["api/agent.ts -> /api/mcp (0 function mới)"]
    Transport["api/_lib/mcp/transport.ts (Streamable HTTP 2025-06-18 + Telemetry)"]
    Registry["api/_lib/mcp/registry.ts (Single Source: Tools + outputSchema + Resources + Prompts)"]
    Norm["BirthInputV2 Normalizer (1 schema + 3 legacy aliases)"]
    Handlers["api/_lib/mcp/handlers.ts (Fast compileChartIR + ReadingDocumentV2 + Rectify HMAC + Vedic)"]
    Render["api/_lib/mcp/renderers.ts (Symmetric Markdown + structuredContent)"]
  end

  subgraph Core["Lazy Core Loaders (api/_lib/data.ts + shared/engine)"]
    Geo["sovana-geo-time / kernel (~5 ms)"]
    Reading["shared/engine (ReadingDocumentV2 + Excerpts)"]
    West["api/_lib/westEngine.ts (Natal / Transits / Synastry / Profections / Vedic)"]
    Rect["api/_lib/rectification.ts + Zhouyi Map"]
  end

  Client -->|"GET discovery"| Static
  Client -->|"POST JSON-RPC 2.0 / GET"| Transport
  Transport --> Registry
  Transport --> Norm --> Handlers
  Handlers --> Geo
  Handlers --> Reading
  Handlers --> West
  Handlers --> Rect
  Handlers --> Render --> Client
```

### 1. Kiến trúc mô-đun `api/_lib/mcp/` (Tách khỏi `mcpRemote.ts` 801 dòng)

Tệp `api/_lib/mcpRemote.ts` được tách thành 5 tệp chuyên biệt rõ trách nhiệm (giữ `api/_lib/mcpRemote.ts` làm facade mỏng export `handleRemoteMcp` và `REMOTE_MCP_TOOLS` để bảo toàn tương thích ngược với `api/agent.ts` và các test hiện hữu):

1.  **`api/_lib/mcp/transport.ts` — Giao thức Streamable HTTP `2025-06-18`:**
    *   Đàm phán `MCP-Protocol-Version`: chấp nhận `2025-06-18` (mặc định) và `2025-03-26`; trả header `MCP-Protocol-Version` khớp phiên bản đã đàm phán.
    *   `GET /api/mcp`: kiểm tra header `Accept`. Nếu chứa `text/event-stream` → trả `405 Method Not Allowed` (`Allow: POST, GET, HEAD, DELETE, OPTIONS` + thông điệp rõ server stateless không mở SSE). Nếu là `GET` thông thường → trả `200` JSON discovery sinh trực tiếp từ `registry.ts`.
    *   Từ chối mảng JSON-RPC batch (`Array.isArray(body)`) bằng lỗi chuẩn `-32600` (tuân thủ `2025-06-18`).
    *   Hỗ trợ đầy đủ các phương thức chuẩn: `initialize`, `notifications/*` (`202`), `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/templates/list`, `resources/read`, `prompts/list`, `prompts/get`.
    *   Gắn `X-Request-Id` và ghi 1 log JSON không PII qua `api/_lib/telemetry.ts` trên mọi JSON-RPC call.
2.  **`api/_lib/mcp/birthInputNormalizer.ts` — Hợp nhất `BirthInputV2` (từ `ADR-001`):**
    *   Chuẩn hóa 1 đầu vào phẳng thống nhất (`date`, `time?`, `hourCertaintyMode?`, `gender`, `location` hoặc `latitude`/`longitude`, `timezoneOffsetMinutes?`, `timeMode: 'civil' | 'true-solar'`, `activeSilo`, `targetYear`) và chấp nhận ngược cả 3 định dạng cũ:
        *   Alias 1: `date` + `time` + `school` (`agentOracle` cũ).
        *   Alias 2: `year`, `month`, `day`, `hour?`, `minute?` (`find_auspicious_dates` / `cast_qimen_chart` cũ).
        *   Alias 3: `birth: { utcIso | date/time, lat/lon }` (`cast_western_natal` cũ).
    *   Nếu thiếu `time` (hoặc `hourCertaintyMode === 'UNKNOWN'`), kích hoạt nhánh bảo toàn 3 trụ thay vì ngầm chọn giờ 12:00 như một giờ sinh thật.
3.  **`api/_lib/mcp/registry.ts` — Thanh ghi Nguồn Sự Thật Duy Nhất (12 Công cụ Gọn + Resources + Prompts):**
    *   Không gọi `vanmenhWasm("mcp.remoteToolsJson", {})`. Khai báo rõ `title`, `description`, `annotations` (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`), `inputSchema` và **`outputSchema`** cho từng công cụ:
        *   **Nhóm Tử Vi & Bát Tự (5 công cụ lõi):**
            1. `cast_ziwei_bazi_chart` — Bản tóm tắt gốc `< 8 KB` (hỗ trợ `timeMode` thật và ca thiếu giờ 3 trụ).
            2. `inspect_ziwei_detail` — Đào sâu gom lô trên `compileChartIR()` (~5 ms): `include: ["palace:<name>", "minor_stars", "dai_han", "phi_tinh", "bazi_cycles", "compare_schools"]`.
            3. `get_grounded_reading` — Luận giải có kiểm chứng (`ReadingDocumentV2` theo danh sách `topics`, kèm Bát Tự độc lập và trích đoạn cổ điển đầy đủ, không cắt 56–72 ký tự).
            4. `rectify_birth_hour` — Khảo giờ sinh đa bước dùng HMAC `rectToken` (`<= 4 KB`, TTL 30 phút, Zero-PII, nối `api/_lib/rectification.ts`).
            5. `sweep_years` — Quét lưu niên Tử Vi + Bát Tự theo khoảng năm (giới hạn cứng `<= 12` năm/lượt).
        *   **Nhóm Đối chiếu, Dịch lý & Lịch pháp Việt Nam (4 công cụ):**
            6. `analyze_hop_ban_synastry` — Sửa rơi `silo`/`school`/`mode`, hỗ trợ đủ 3 chế độ `HON_NHAN` / `HOP_TAC` / `CHA_ME_CON_CAI` + 8 đường Phi Hóa.
            7. `cast_liuyao_iching` — Lục Hào + Mai Hoa có đính kèm quẻ từ/hào từ Chu Dịch từ `getZhouyiHexagramMap()`.
            8. `cast_qimen_chart` — Kỳ Môn Độn Giáp Chai Bu (chấp nhận `BirthInputV2` + alias cũ).
            9. `vietnam_calendar_and_geo` (hoặc giữ tên tương thích `resolve_vietnam_location` + `convert_vietnam_calendar` + `find_auspicious_dates` — giữ nguyên các tên công cụ cũ đang được test & client gọi để tránh breaking change!).
        *   **Nhóm Tây phương & Jyotish (gọn qua tham số hoặc giữ tương thích):**
            *   Giữ tương thích các công cụ Tây phương đang được test (`cast_western_natal`, `compute_transits`, `compute_synastry`, `compute_profections`) và bổ sung `cast_vedic_chart` gọi `computeWestVedic()`, đồng thời gom nhóm rõ trong tài liệu `/agents` và `.well-known/mcp.json` (tổng bề mặt công cụ giữ gọn trong tầm kiểm soát, ưu tiên gom lô cho mọi công cụ đào sâu mới thay vì đẻ 6–8 tool đơn lẻ).
        *   *(Quyết định giữ tên cũ `resolve_vietnam_location`, `convert_vietnam_calendar`, `find_auspicious_dates`, `ask_ziwei_master` alias và 4 tool Tây phương đảm bảo 0 lỗi vỡ tương thích ngược với bộ `tests/server/mcp-remote.test.ts` hiện hữu, trong khi 5 công cụ mới/nâng cấp gom toàn bộ nhu cầu đào sâu không mất dữ liệu!)*
    *   **Resources tĩnh (`resources/templates/list` + `resources/read`):**
        *   `vanmenh://excerpts/{id}`: tra từ danh mục trích đoạn sạch (`readingSourceExcerpts*`), trả `mimeType: 'application/json'`.
        *   `vanmenh://rules/{id}`: tra từ danh mục quy tắc đã thẩm định sạch của `shared/engine/rules/` (chặn cứng `II.11.*`, `II.13.3.46`, `III.3.2.16–18` và mọi mã `VM-*` từ `kb/vanmenh_rules.json`).
    *   **Prompts chuẩn (`prompts/list` + `prompts/get`):**
        *   `read_full_chart_vi`, `unknown_hour_triage`, `compare_relationship_hopban`, `annual_timing_review` — trả khung hướng dẫn sử dụng đúng thứ tự công cụ, tuân thủ Zero-Hallucination và ranh giới hệ phái.
4.  **`api/_lib/mcp/handlers.ts` & `api/_lib/mcp/renderers.ts`:**
    *   Gọi đúng hàm nạp lười theo công cụ (`ensureGeoTimeReady` cho GIS/Lịch, `ensureKernelReady` cho `inspect_ziwei_detail`/`sweep_years`, `ensureZhouyiReady` cho Lục Hào, `ensureRectificationReady` cho `rectify_birth_hour`, không gọi `ensureKbRulesReady` ở các đường chạy nhẹ).
    *   `renderers.ts` sinh đồng nhất bản Markdown súc tích (`content[0].text`) khớp 1-1 với dữ liệu JSON (`structuredContent`), luôn đính kèm mã băm SHA-256 xác minh và danh sách URI `vanmenh://` có thể tra tiếp.

### 2. Tự phát hiện Tĩnh, Miễn trừ Routing/SW & Bảo mật Bundle

1.  **Tệp tĩnh trong `apps/web/public/`:**
    *   `apps/web/public/.well-known/mcp.json`: chuẩn discovery cho Remote MCP endpoint (`https://vanmenh-tuvi.vercel.app/api/mcp`, `protocolVersion: '2025-06-18'`, `transport: 'streamable-http'`, danh sách công cụ/resource templates/prompts đồng bộ từ `registry.ts`).
    *   `apps/web/public/openapi.json`: đặc tả OpenAPI 3.1 cho các endpoint công khai (`/api/mcp`, `/api/agent`, `/api/west/*`, `/api/hop-ban`, `/api/trach-nhat`).
    *   **Ràng buộc bắt buộc với `bundle-security.test.ts`:** Cả `.well-known/mcp.json` và `openapi.json` (vốn sẽ được Vite sao chép sang `apps/web/dist/`) tuyệt đối không được chứa chuỗi cấm (`sovana-kernel`, `sovana-solver`, `sovana-geo-time`, `@vanmenh/kb`, `VM-CT-`, `VM-PT-`, `ephemeris_1900_2100.bin`).
2.  **Miễn trừ ở 2 lớp (Vercel + PWA Service Worker):**
    *   `vercel.json`: bổ sung `\\.well-known/mcp\\.json$|openapi\\.json$` vào biểu thức negative lookahead ở dòng 22 (để không bị rewrite về `/index.html`), và thêm header `Content-Type: application/json; charset=utf-8` + `Access-Control-Allow-Origin: *` + `Cache-Control: public, max-age=3600` cho hai đường dẫn này.
    *   `apps/web/public/sw.js`: bổ sung `'/.well-known/mcp.json'` và `'/openapi.json'` vào `NON_HTML_DISCOVERY_EXACT` và nâng `CACHE_NAME` từ `'vanmenh-shell-v0.8.0'` lên `'vanmenh-shell-v0.9.0'`.
3.  **Cập nhật tài liệu người dùng & AI (`llms.txt`, `skill.md`, `sitemap.xml`, `AgentsGuidePage.tsx`):**
    *   Đưa Remote MCP (`https://vanmenh-tuvi.vercel.app/api/mcp`, `2025-06-18`) lên vị trí ưu tiên số 1 trên `llms.txt`, `skill.md` và `AgentsGuidePage.tsx` (lộ trình 1: Hosted Remote MCP 0 cài đặt; lộ trình 2: Local Stdio `npx -y sovana-mcp` chạy offline).
    *   Bổ sung test CI `tests/server/mcp-discovery-parity.test.ts` đọc trực tiếp `api/_lib/mcp/registry.ts` và xác nhận tên công cụ, URI mẫu và endpoint khớp 100% với `.well-known/mcp.json`, `llms.txt`, `skill.md` và `AgentsGuidePage.tsx`.

--------------------------------------------------------------------------------

## Alternatives Considered

### Alternative A: Cấp token trạng thái mờ đục (`chartStateToken`) chứa dữ liệu sinh cho mọi công cụ đào sâu và URI Resource
*   **Pros:** Giảm số trường đầu vào khi agent gọi nhiều công cụ liên tiếp cho cùng một lá số.
*   **Cons:** Nếu mã hóa không chặt hoặc không mã hóa sẽ làm rò rỉ dữ liệu ngày giờ sinh vào log/URI Resource; các LLM thường hay cắt cụt hoặc sửa nhầm chuỗi token dài; đồng thời phá khả năng gọi độc lập 1 lượt cho từng công cụ đào sâu.
*   **Reason for Rejection:** Rejected by author: dùng 1 lược đồ phẳng thống nhất `BirthInputV2` cho mọi công cụ truy vấn thuần túy (~5 ms trên `compileChartIR()`), giữ MCP Resource hoàn toàn tĩnh không PII (`vanmenh://excerpts/{id}`, `vanmenh://rules/{id}`), và chỉ dùng HMAC `rectToken` có giới hạn (`<= 4 KB`, TTL 30 phút, Zero-PII) cho riêng quy trình khảo giờ nhiều bước `rectify_birth_hour`.

### Alternative B: Mở 16+ công cụ đơn lẻ (tách riêng `get_minor_stars`, `get_dai_han`, `get_phi_tinh`, `get_bazi_cycles`, `compare_schools`, `get_palace`)
*   **Pros:** Mỗi công cụ chỉ làm đúng 1 việc nhỏ.
*   **Cons:** Làm phình kích thước schema `tools/list` tốn nhiều token ngữ cảnh ở mọi lượt gọi của AI agent, đồng thời buộc agent phải gọi 6–8 request liên tiếp cho 1 lá số, dễ chạm trần rate limit `20 req/phút` ở chế độ ẩn danh.
*   **Reason for Rejection:** Rejected by author: gom toàn bộ thao tác đào sâu lá số vào 1 công cụ gom lô `inspect_ziwei_detail(include: [...])` giúp agent lấy đủ dữ liệu trong 1 lượt gọi.

### Alternative C: Biên dịch lại tarball Rust WASM (`vendor/sovana-geo-time-0.7.0.tgz`) để cập nhật `mcp.remoteToolsJson`
*   **Pros:** Giữ nguyên cơ chế nạp danh sách công cụ cũ trong `mcpRemote.ts`.
*   **Cons:** Phải đụng kho Rust ngoài, phá mốc bất biến gói vendored `0.7.0`, kéo dài vòng lặp chỉnh mô tả/schema và không thể tự đồng bộ với `ReadingDocumentV2` phía TypeScript.
*   **Reason for Rejection:** Rejected by author: chuyển thanh ghi Remote MCP sang `api/_lib/mcp/registry.ts` bằng TypeScript, giữ nguyên tarball Rust WASM không đụng tới.

### Alternative D: Triển khai JSON-RPC Batching & SSE Streaming trên Vercel Hobby
*   **Pros:** Hỗ trợ client cũ gửi nhiều request trong 1 mảng JSON.
*   **Cons:** Đặc tả MCP `2025-06-18` đã chính thức loại bỏ JSON-RPC batching; còn SSE giữ kết nối dài không phù hợp mô hình serverless stateless và dễ hết thời gian chờ của Vercel Hobby.
*   **Reason for Rejection:** Rejected by author: tuân thủ nghiêm chuẩn `2025-06-18` (từ chối batch bằng `-32600`, trả `405` cho `GET` `Accept: text/event-stream`).

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Security & Privacy:**
    *   Zero-PII trên mọi log JSON `telemetry.ts`, trên HMAC `rectToken`, và trên toàn bộ MCP Resources (`vanmenh://excerpts/*`, `vanmenh://rules/*`).
    *   Kiểm `bundle-security.test.ts`: `0` chuỗi cấm trong `apps/web/dist/.well-known/mcp.json`, `apps/web/dist/openapi.json` và mọi tệp build khác.
    *   Giới hạn thân request MCP ở `24 KB`, giới hạn `sweep_years` `<= 12` năm/lượt, giới hạn `rectToken <= 4 KB` và TTL `30` phút, giữ cơ chế xác thực `VANMENH_MCP_API_KEYS` (timing-safe SHA-256) và rate limit Upstash (`20 req/phút` ẩn danh, `120 req/phút` có API key).
*   **Performance & Platform Budgets:**
    *   `0` Vercel serverless function mới (vẫn `<= 12` functions, đi qua `api/agent.ts`).
    *   `cast_ziwei_bazi_chart` mặc định `< 8 KB` JSON; `inspect_ziwei_detail` chạy trên `compileChartIR()` `< 50 ms` warm (không chạy DAG 1.863 luật và không nạp `kb/vanmenh_rules.json`).
*   **Backward Compatibility & Rollout:**
    *   Bảo toàn 100% tên công cụ cũ và 3 định dạng ngày sinh cũ qua bộ chuẩn hóa `birthInputNormalizer.ts` để không làm gãy các client đang dùng phiên bản `0.7.0`.
    *   Phát hành trong `PR B` độc lập trên nhánh và worktree riêng sau khi `ADR-001` và `PR A1` đã merge vào `main`.

--------------------------------------------------------------------------------

### Additional Resources

*   Design Doc A (`docs/designs/2026-12-16-web-reading-v2-and-verified-llm.md`) — Hợp đồng `ADR-001` (`BirthInputV2`, `ReadingDocumentV2`, `vanmenh://`) và hạ tầng nạp lười `api/_lib/data.ts` + `telemetry.ts`.

### Future Improvements

*   **Phase C — OAuth 2.1, API Key Self-Service & MCP Apps UI:** Chỉ mở rộng khi lưu lượng tích hợp agent thương mại tăng vượt ngưỡng ẩn danh.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Target Files to Create / Modify

1.  **`api/_lib/mcp/birthInputNormalizer.ts`** (**Create**)
    *   **Type / Scope:** MCP Unified Input Adapter (dùng `BirthInputV2` từ `shared/contracts/birthInput.ts`).
    *   **Proposed Changes:** Chuẩn hóa 1 đầu vào phẳng thống nhất kèm bộ chuyển đổi ngược cho cả 3 định dạng cũ (`date/time`, `year/month/day`, `birth.utcIso`), xử lý `time` tùy chọn (`hourCertaintyMode: 'UNKNOWN'`) và tôn trọng `timeMode: 'civil' | 'true-solar'`.
2.  **`api/_lib/mcp/registry.ts`** (**Create**)
    *   **Type / Scope:** Single-Source TypeScript MCP Registry.
    *   **Proposed Changes:** Khai báo đầy đủ danh sách công cụ Remote MCP kèm `annotations`, `inputSchema`, `outputSchema`, danh sách `RESOURCE_TEMPLATES` (`vanmenh://excerpts/{id}`, `vanmenh://rules/{id}`), và danh sách `MCP_PROMPTS` (4 workflow chuẩn); loại bỏ phụ thuộc vào `vanmenhWasm("mcp.remoteToolsJson", {})`.
3.  **`api/_lib/mcp/rectToken.ts`** (**Create**)
    *   **Type / Scope:** Stateless HMAC Token for Multi-Step Birth-Hour Rectification.
    *   **Proposed Changes:** Ký và xác thực `rectToken` bằng `HMAC-SHA256` (`RECT_TOKEN_SECRET` / fallback secret nội bộ theo chuẩn `enhanceToken`), kích thước `<= 4 KB`, TTL 30 phút, chỉ lưu câu hỏi đã hỏi/đáp án/mã băm, tuyệt đối không chứa tên hay tọa độ thô.
4.  **`api/_lib/mcp/resources.ts`** (**Create**)
    *   **Type / Scope:** Static Curated Corpus Resource Resolver.
    *   **Proposed Changes:** Giải quyết `vanmenh://excerpts/{id}` từ tập trích đoạn sạch (`readingSourceExcerpts*`) và `vanmenh://rules/{id}` từ chỉ mục quy tắc sạch của `shared/engine/rules/`; từ chối cứng `II.11.*`, `II.13.3.46`, `III.3.2.16–18` và mọi mã từ `kb/vanmenh_rules.json`.
5.  **`api/_lib/mcp/handlers.ts`** (**Create**)
    *   **Type / Scope:** MCP Tool & Prompt Execution Engine.
    *   **Proposed Changes:** Triển khai `cast_ziwei_bazi_chart` (`< 8 KB`, `timeMode` thật, hỗ trợ thiếu giờ), `inspect_ziwei_detail` (chạy trực tiếp `compileChartIR()` trả gom lô phụ tinh, 10 Đại Hạn, Bắc Phái Phi Tinh, Bát Tự Đại Vận, so sánh 3 phái), `get_grounded_reading` (trả `ReadingDocumentV2` không cắt chữ kèm trích đoạn), `rectify_birth_hour` (dùng `api/_lib/rectification.ts` + `rectToken`), `sweep_years` (`<= 12` năm), `cast_vedic_chart` (`computeWestVedic()`), sửa rơi `silo`/`school`/`mode` ở `analyze_hop_ban_synastry`, bổ sung Chu Dịch từ `getZhouyiHexagramMap()` ở `cast_liuyao_iching`, và dùng hàm nạp lười tương ứng từ `api/_lib/data.ts`.
6.  **`api/_lib/mcp/renderers.ts`** (**Create**)
    *   **Type / Scope:** Symmetric Markdown + Structured JSON Formatter.
    *   **Proposed Changes:** Sinh đồng nhất `content[0].text` (Markdown dễ đọc, đầy đủ dẫn chứng & SHA-256) khớp 1-1 với `structuredContent` theo `outputSchema`.
7.  **`api/_lib/mcp/transport.ts`** (**Create**)
    *   **Type / Scope:** Streamable HTTP `2025-06-18` JSON-RPC Handler.
    *   **Proposed Changes:** Đàm phán `MCP-Protocol-Version` (`2025-06-18` / `2025-03-26`), `405` cho `GET` `Accept: text/event-stream`, `200` JSON discovery cho `GET` thường, từ chối JSON-RPC batch (`-32600`), định tuyến đủ `tools/*`, `resources/*`, `prompts/*`, và ghi log Zero-PII kèm `X-Request-Id` qua `api/_lib/telemetry.ts`.
8.  **`api/_lib/mcpRemote.ts`** (**Modify**) & **`api/_lib/agentOracle.ts`** (**Modify**)
    *   **Type / Scope:** Facade & Shared Oracle Bugfixes.
    *   **Proposed Changes:** Chuyển `api/_lib/mcpRemote.ts` thành facade mỏng xuất `handleRemoteMcp` và `REMOTE_MCP_TOOLS` từ `api/_lib/mcp/*`. Trong `api/_lib/agentOracle.ts`, sửa rơi `silo`/`mode` cho `synastry`, đính văn Chu Dịch cho `iching`, tôn trọng `timeMode` và cập nhật `buildAgentManifest()` đồng bộ `/api/mcp`.
9.  **`apps/web/public/.well-known/mcp.json`** & **`apps/web/public/openapi.json`** (**Create**)
    *   **Type / Scope:** Static Machine-Readable Discovery Files.
    *   **Proposed Changes:** Khai báo Remote MCP `2025-06-18` và OpenAPI 3.1 công khai; kiểm chắc `0` chuỗi cấm theo `bundle-security.test.ts`.
10. **`vercel.json`** & **`apps/web/public/sw.js`** (**Modify**)
    *   **Type / Scope:** Edge Routing & PWA Service Worker Exemptions.
    *   **Proposed Changes:** Miễn trừ `/.well-known/mcp.json` và `/openapi.json` khỏi SPA rewrite ở `vercel.json:22` kèm header JSON/CORS; bổ sung 2 đường dẫn vào `NON_HTML_DISCOVERY_EXACT` trong `sw.js` và nâng `CACHE_NAME` lên `'vanmenh-shell-v0.9.0'`.
11. **`apps/web/public/llms.txt`**, **`apps/web/public/skill.md`**, **`apps/web/public/sitemap.xml`**, **`apps/web/src/components/AgentsGuidePage.tsx`** (**Modify**)
    *   **Type / Scope:** Human & Agent Documentation Parity.
    *   **Proposed Changes:** Đưa Hosted Remote MCP `/api/mcp` (`2025-06-18`) lên đầu tài liệu với 2 lộ trình rõ (*Hosted Remote MCP 0 cài đặt* vs *Local Stdio `npx -y sovana-mcp`*), đồng bộ danh sách công cụ/resources/prompts và thêm đường dẫn mới vào `sitemap.xml`.
12. **Test Suites `PR B` (`tests/server/mcp-remote-v2-protocol.test.ts`, `tests/server/mcp-drilldown-and-resources.test.ts`, `tests/server/mcp-discovery-parity.test.ts`, cập nhật `tests/server/mcp-remote.test.ts`, `tests/server/agent-oracle.test.ts`, `tests/server/bundle-security.test.ts`)** (**Create / Modify**)
    *   **Type / Scope:** Protocol Conformance, Tool Accuracy, Security & Discovery Parity Tests.
    *   **Proposed Changes:** Kiểm đủ Streamable HTTP `2025-06-18` (`405` SSE, từ chối batch, đàm phán phiên bản, `outputSchema`), kiểm không mất phụ tinh/Đại Hạn/Phi Tinh/Bát Tự Đại Vận ở `inspect_ziwei_detail`, kiểm `rectify_birth_hour` HMAC 2 bước + từ chối token giả/hết hạn, kiểm `sweep_years > 12` bị chặn, kiểm `resources/read` chặn `II.11.*`/`II.13.3.46`/`III.3.2.16–18`/`VM-*`, kiểm đồng nhất 100% giữa `registry.ts` với `.well-known/mcp.json`/`llms.txt`/`skill.md`/`AgentsGuidePage.tsx`, và kiểm `bundle-security.test.ts` xanh với 2 tệp JSON mới trong `dist/`.

### Verification Plan

*   **Data, Typecheck & Build:** `pnpm run validate:data`, `pnpm run typecheck`, `pnpm run build` (xác minh entry JS `< 280.000 B`, `0 .map`, và đếm số file trong `api/` vẫn `<= 12`).
*   **Security & Discovery Checks:** `tests/server/bundle-security.test.ts` (xác minh `dist/.well-known/mcp.json` và `dist/openapi.json` không chứa bất kỳ chuỗi cấm nào) và `tests/server/mcp-discovery-parity.test.ts`.
*   **Unit & Protocol Suites:** `pnpm run test` (gồm `mcp-remote.test.ts`, `mcp-remote-v2-protocol.test.ts`, `mcp-drilldown-and-resources.test.ts`, `agent-oracle.test.ts`), `pnpm run test:guardrails`, `pnpm run project:test`.
*   **Code Review & Tracker Sync:** Chạy **CodeRabbit CLI** trên toàn bộ diff của `PR B` (0 Critical/Major); cập nhật `docs/project/HANDOFF.md`, `TASKS.csv`, `CHECKS.csv`, chạy `pnpm run project:snapshot` và `pnpm run project:check`.

--------------------------------------------------------------------------------

*Drafted with EGM*
