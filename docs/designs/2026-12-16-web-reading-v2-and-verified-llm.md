# Vận Mệnh v2 — Hợp nhất Luận giải Web, Nguồn Sự Thật Duy Nhất & Nâng cấp AI Kiểm Chứng (Design Doc A: `ADR-001`, `PR A1`, `PR A2`)

*   **Author:** Nguyễn Thanh Thế (`@nguyenthanhthe`)
*   **Status:** Proposed
*   **Date:** 2026-12-16
*   **Related Docs:** `docs/project/HANDOFF.md` · Design Doc B (`docs/designs/2026-12-16-remote-mcp-platform-v2.md`, dùng chung `ADR-001`)

--------------------------------------------------------------------------------

## Overview

Vận Mệnh đã hoàn tất lõi tính lịch pháp–an sao bằng Rust/WASM (`sovana-geo-time`, `sovana-kernel`, `sovana-solver`), phủ 100% các nhánh khả thi của *Tử Vi Đẩu Số Tân Biên* (499 nhánh / 347 mục tích hợp và kiểm WASM+DOM ở PR #25) cùng bộ đánh giá Bát Tự độc lập (*Tử Bình Chân Thuyên* + *Cùng Thông Bảo Giám*). Tuy vậy, lớp hiển thị luận giải Web và đường ống sinh văn AI vẫn tách rời nhau: trình duyệt đang tải và tính lại phần lớn bộ quy tắc trên client, ghép thành hàng chục thẻ rời rạc khó đọc, còn đường ống LLM có kiểm chứng đang chạy rỗng (`NoopReadingModelClient`) trong khi bộ kiểm chứng regex hiện tại vừa chặn oan tiếng Việt tự nhiên vừa bỏ lọt sao phụ bịa.

Tài liệu thiết kế này (Design Doc A) khóa ba bước nối tiếp trên mặt trận Web và lõi chia sẻ:

1.  **`ADR-001` (Contract Freeze):** Chốt cấu trúc dữ liệu chung (`ReadingDocumentV2`, `ReadingDraftV2`, `BirthInputV2`, và hệ định danh nguồn cổ điển `vanmenh://`) dùng chung giữa Web (`PR A1`/`PR A2`) và Remote MCP (`PR B`).
2.  **`PR A1` (Mốc lên Live v1 — Zero-LLM):** Gom toàn bộ bộ luật về server (`shared/engine/` tách khỏi `shared/contracts/`), xóa ~616 KB bộ giải trùng lặp trên trình duyệt, cắt tải `/api/chart/bundle` từ ~773 KB về `<= 250 KB`, chuyển bài đọc 6 chương sang mạch văn liền mạch gọn sâu (Kiểu A: 150–250 từ/chương, đúng 1 ngăn kéo nguồn/chương), viết lại 42 quy tắc Wave 3 bằng tiếng Việt tự nhiên, mở khóa Bát Tự độc lập cho mọi chương, và dọn giao diện Web về đúng 7 bề mặt lõi trước khi kiểm trên điện thoại thật và phát hành Live v1.
3.  **`PR A2` (Nâng cấp AI kiểm chứng & Quan sát vận hành):** Bật đường ống 2 tầng (`Gemini 2.5 Flash` + Upstash Redis Zero-PII cache + mạch ngắt ngân sách ngày → bộ ghép văn tất định của `PR A1`) tái sử dụng endpoint `api/expert/[action].ts` hiện có, thay bộ kiểm chứng regex cũ bằng cơ chế **Tokenized Entity Handles** (`[[S1]]`, `[[B_S2]]`, `[[P1]]`, `[[R1]]`) kết hợp điền nhãn tất định trên server, và đưa tùy chọn nâng cấp AI theo từng chương lên Web mà không làm nhảy chữ khi người dùng đang đọc.

## The Problem

Qua kiểm tra mã nguồn trực tiếp tại mốc `b7f79ae` (PR #25), hệ thống Web đang mắc 6 nhóm vấn đề chặn trải nghiệm người dùng phổ thông và làm tăng chi phí bảo trì:

1.  **Bài đọc vỡ mảnh, dài và mâu thuẫn nội tại:**
    *   `PlainReadingView.tsx` hiện dựng **20–26 thẻ quy tắc rời rạc** kèm **20–26 ngăn kéo `<details>`** (~2.100–2.300 từ), lặp câu rào đón pháp lý 10–20 lần trên một trang.
    *   Phần mở đầu (Hero) đọc từ bảng mô tả tĩnh 14 chính tinh (`readingCopy.ts`), bỏ qua miếu/hãm, Tuần–Triệt và sao mượn/chiếu, nên dễ lệch với nội dung các chương phía dưới.
    *   Cả chương `Bản thân` (`SELF_STRUCTURAL_BG_SECTIONS`) lẫn `Nghề` (`CAREER_CROSS_PALACE_SECTIONS`) đều có lỗi tự mâu thuẫn: in ~500 từ từ quy tắc Wave 3 và Bát Tự rồi vẫn hiện câu *"Chưa có quy tắc nguồn đã rà..."* ở cuối.
    *   Chương `Tình cảm` bỏ trống trên **3/4 lá số thật** vì Bát Tự chỉ chạy khi *Tân Biên* đã có quy tắc khớp.
2.  **Văn bản Wave 3 rò rỉ ký hiệu biên tập nội bộ:**
    *   `shared/tanBienWave3Rules.ts` bị nén ngắn dưới 20 KB để nhét vào bundle trình duyệt, khiến chuỗi ghi chú nguồn nội bộ (`L2582 sót chữ`, `7.32 đảo cực`, `tách 12.39`) và cụm viết tắt cụt ngữ (`cần thích nghi đầu`, `Cùng cực (thuận lý). Tham khảo.`) hiển thị thẳng ra màn hình người đọc.
3.  **Trùng lặp 8 bộ luật, phình tải mạng và phụ thuộc vòng:**
    *   `/api/chart/bundle` trả về **~773 KB JSON** mỗi lần xem lá số (chứa 3 bản sao không dùng ở UI là `namPhaiSheet`/`toanThuSheet`/`bacPhaiSheet`, `domainSections` trùng lặp, `allProvenanceChips` từ 1.863 luật cũ, và `groundedReadings` 100,5 KB kèm `packet.facts[]` thô).
    *   Cùng lúc, trình duyệt vẫn phải tải **~616 KB JS** chứa các bản sao luật (`continuousReadingChapters` 324 KB, `PalaceDetailContent` 171 KB, `careerRelationshipSourceReadings` 121 KB) và kéo theo đồ thị import vòng 4 chiều trong `shared/` (`tanBienExpandedRules` ↔ `tanBienWave3Rules` ↔ `topicEvidenceCore` ↔ `topicEvidenceExpandedTopics`).
4.  **Giao diện Web dư thừa bề mặt chưa đạt chuẩn phát hành:**
    *   Thanh công cụ phụ (`ExtendedToolsTab.tsx`, `StudioShell.tsx`, `EastStudioWorkspace.tsx`) vẫn phơi bày `Chọn Ngày Tốt` (`TrachNhatTab`), `Gieo quẻ Lục Hào`, `Hỏi Chuyên Gia` cũ (đang gọi CF Worker lỗi HTTP 400 ở chủ đề Hạn năm và cắt TTS ở 450 ký tự), `6 Chương Sâu` (`LiveReadingInspector` trùng với bài 6 chương), `Âm thanh nền`, `Poster PNG`, `Chia sẻ link` và nút `Scholarly X-Ray`.
5.  **Đường ống AI phân mảnh và bộ kiểm chứng regex lỗi kiến trúc:**
    *   Hệ thống có 3 đường ống AI không nối nhau: `readingAgent.ts` gắn `NoopReadingModelClient` (không chạy model thật), `deepRead.ts` không có UI gọi và không kiểm chứng, còn `workers/vanmenh-ai` không có verifier và không dùng được làm server-to-server fallback (chặn Turnstile 403, giới hạn 15 req/60s chung IP NAT Vercel, cắt 16 KB / 780 token).
    *   `verifyReadingDraft` (360 dòng regex) bác bỏ khoảng 70–90% câu tiếng Việt hợp lệ (bắt nhầm cụm thông thường như `"bình lặng"`, `"chắc chắn"`, `"Trong Tử Vi..."`, `"không thay thế việc chẩn đoán"`) nhưng chỉ quét 14 chính tinh — cho phép LLM bịa sao phụ (`Lộc Tồn`, `Kình Dương`, `Địa Không`), Tứ Hóa hoặc Tuần–Triệt mà vẫn lọt kiểm tra.
6.  **Giới hạn cứng của hạ tầng Vercel Hobby:**
    *   Thư mục `api/` đã chạm trần **12/12 serverless functions**. Mọi năng lực mới trên server phải tái sử dụng route động hiện có (`api/chart/bundle.ts`, `api/expert/[action].ts`, `api/agent.ts`) và tách hàm nạp dữ liệu `ensureServerDataReady()` thành nạp lười từng tệp để tránh đọc tệp `kb/vanmenh_rules.json` (2,51 MB) ở mọi cold start.

## Goals

### Mục tiêu `ADR-001` (Khóa hợp đồng dữ liệu)
*   **G1 — Hợp đồng đơn nhất giữa Web và MCP:** Định nghĩa và đóng băng 4 lược đồ TypeScript trong `shared/contracts/`: `ReadingDocumentV2`, `ReadingDraftV2` (`schemaVersion: '2.0.0'`), `BirthInputV2`, và danh mục định danh trích đoạn/quy tắc sạch `vanmenh://` (loại trừ hoàn toàn mục y khoa, mục bị chặn `II.13.3.46`, và mục thiếu nguồn `III.3.2.16–18`).

### Mục tiêu `PR A1` (Hợp nhất nguồn sự thật & Đọc Web v2 — Điều kiện phát hành Live v1)
*   **G2 — Bài đọc 6 chương liền mạch Kiểu A:**
    *   Mỗi chương có độ dài mục tiêu **150–250 từ** (~1.000–1.500 từ toàn bài), sắp xếp nhất quán theo mạch: *Nhận định trục* (gộp nhóm Thuận / Cách cục và Cản / Điều kiện đổi hướng, phân biệt rõ sao cư thật với sao mượn/chiếu) → *Hàm ý thực tế* → *Đối chiếu Bát Tự độc lập* (ghi rõ Cùng hướng / Khác hướng / Thiếu căn cứ + Điều Hậu nếu có).
    *   Mỗi chương có **đúng 1 ngăn kéo "Cơ sở & Nguồn (N quy tắc)"** thu gọn ở cuối chương; bỏ toàn bộ 20–26 `<details>` vụn và bỏ câu rào đón lặp giữa đoạn (gom về 1 ghi chú phương pháp ở chân trang; riêng `Tật Ách` giữ 1 ghi chú phạm vi văn hóa, không chẩn đoán bệnh).
    *   Hero đầu trang sinh từ dữ kiện thật của lá số (Mệnh–Thân–Cục–Mùa sinh–độ sáng/Tuần–Triệt) kèm 2–3 điểm nổi bật đồng bộ với nội dung 6 chương và thanh nhảy nhanh 6 chương.
    *   Sửa triệt để lỗi tự mâu thuẫn ở `Bản thân` và `Nghề`; mở khóa Bát Tự độc lập để chương `Tình cảm` không bị trống khi có đủ Tứ Trụ.
    *   Viết lại toàn bộ **42 quy tắc Wave 3** sang tiếng Việt tự nhiên, **0 ký hiệu nội bộ** (`L2582`, `7.32`, `12.39`, dấu chấm cụt).
    *   Đồng bộ cùng nguồn dữ liệu server cho 4 module đọc: `PlainReadingView` (6 chương), `DateReading` (thiếu giờ — 3 trụ + Bát Tự 3 trụ + Mùa sinh/Nạp Âm), `PalaceEditorialSheet` (12 cung), và `PrintFullDossier` (In A4 gọn trang).
*   **G3 — Một nguồn sự thật trên server & Cắt tải bundle:**
    *   Tách `shared/contracts/` (an toàn cho trình duyệt, `< 5 KB`) khỏi `shared/engine/` (chỉ chạy server, **0 vòng lặp import**).
    *   Xóa ~616 KB bộ tính luật trùng lặp trên `apps/web/src/components/plain-reading/` và `PalaceDetailContent`.
    *   Giảm kích thước phản hồi `/api/chart/bundle` từ ~773 KB xuống **`<= 250 KB`** (giữ `activeSheet`, bỏ 3 bản sao `namPhaiSheet`/`toanThuSheet`/`bacPhaiSheet` khỏi mặc định, bỏ `domainSections`, chỉ trả `allProvenanceChips` khi có `includeXray: true`, lược `packet.facts[]` thô khỏi phản hồi Web).
    *   Giữ entry JS `< 280.000 B`, `0` tệp `.map`, `0` chuỗi cấm theo `bundle-security.test.ts` trong `apps/web/dist/`, và số function Vercel giữ nguyên `<= 12`.
*   **G4 — Dọn gọn giao diện Web v1 về đúng 7 bề mặt lõi:**
    *   Chỉ hiển thị trên giao diện Web v1: (1) `Luận giải 6 chương` + `Đọc theo ngày thiếu giờ`, (2) `Toàn bàn 12 cung` + `In A4`, (3) `Bát Tự` (tách riêng khỏi Lục Hào), (4) `Hợp bàn`, (5) `Khảo giờ sinh`, (6) `Hồ sơ đã lưu` + `Từ điển Hán-Việt`, (7) `/agents`.
    *   Ẩn khỏi giao diện Web v1: `Chọn Ngày Tốt`, `Âm thanh nền`, `Poster PNG`, `Chia sẻ link công khai`, `6 Chương Sâu` (`LiveReadingInspector`), `Hỏi Chuyên Gia` cũ (CF Worker), nút `Scholarly X-Ray` công khai (chỉ bật bằng `?xray=1` cho kiểm tra kỹ thuật), và `Gieo quẻ Lục Hào` (giữ backend cho MCP). Giữ nguyên route tách biệt `/en/west` (lazy chunk, 0 KB vào East).
    *   Mốc xuất xưởng Live v1: toàn bộ unit/integration/Playwright/4-viewport Axe/CodeRabbit CLI xanh và kiểm thực tế trên điện thoại thật qua Vercel Preview.

### Mục tiêu `PR A2` (Nâng cấp AI kiểm chứng & Quan sát vận hành — Sau Live v1)
*   **G5 — Đường ống AI 2 tầng không bịa sao, không nhảy chữ:**
    *   Triển khai cơ chế **Tokenized Entity Handles** (`[[S1]]`, `[[B_S2]]`, `[[P1]]`, `[[R1]]`) + **Điền nhãn tất định trên server** bao phủ đầy đủ 14 chính tinh, ~30 phụ tinh/sát tinh/cát tinh, Tứ Hóa, và Tuần–Triệt; server tự giữ quyền sinh `placementVi`, `flipConditionVi` và trích dẫn nguồn.
    *   Nối `Gemini 2.5 Flash` (`thinkingBudget: 0`, JSON `responseSchema`) qua action nâng cấp gom lô trong `api/expert/[action].ts` hiện có, xác thực bằng `enhanceToken` HMAC không chứa PII do `/api/chart/bundle` cấp sau Turnstile.
    *   Lưu đệm kết quả theo khóa Zero-PII `sha256(canonicalPacket + promptVer + ruleVer)` trên Upstash Redis kèm mạch ngắt ngân sách theo ngày; mọi lỗi schema, timeout, vượt ngân sách hoặc rớt verifier lập tức giữ bản đọc tất định của `PR A1`.
    *   Nút nâng cấp AI đặt ở chế độ **chủ động bấm theo chương** (hoặc mở rộng bổ sung), tuyệt đối không tự ghi đè văn bản khi người dùng đang đọc.
    *   Phát 1 bản ghi JSON quan sát không PII kèm `X-Request-Id` trên mỗi lần sinh bài đọc; tách `ensureServerDataReady()` thành nạp lười từng tệp; gỡ mã chết `api/_lib/deepRead.ts` và `createRagflowSourceRetriever`.

## Non-Goals

*   **Không chỉnh sửa nhân Rust WASM hay golden test:** Không đóng gói lại `vendor/sovana-*-0.7.0.tgz`, không hạ chuẩn hay đổi baseline `CORE-04`.
*   **Không thêm quy tắc luận giải *Toàn Thư* hay *Bắc Phái* mới trong `PR A1`/`PR A2`:** Các hệ phái ngoài Nam Phái hiển thị cấu trúc 12 cung + Bát Tự độc lập đã kiểm chứng cùng ghi chú ranh giới nguồn minh bạch; việc soạn thêm luật đa phái tách thành đợt riêng sau khi hợp nhất xong.
*   **Không dùng Cloudflare Worker `vanmenh-ai` làm tầng dự phòng AI cho 6 chương:** Cũng không xếp bản vá lỗi 400/TTS của CF Worker vào đường găng Live v1 vì tab `Hỏi Chuyên Gia` cũ đã ẩn khỏi Web v1.
*   **Không gộp nâng cấp Remote MCP (`PR B`) vào tài liệu này:** Giao thức MCP `2025-06-18`, thanh ghi `api/_lib/mcp/registry.ts`, các công cụ đào sâu và tệp tự phát hiện được đặc tả riêng trong Design Doc B dùng chung `ADR-001`.
*   **Không xây tài khoản người dùng, cơ sở dữ liệu lưu hồ sơ trên server, OAuth hay thanh toán:** Dữ liệu hồ sơ tiếp tục lưu cục bộ trên trình duyệt; mọi payload gửi cho AI và cache tuyệt đối không chứa tên, ngày sinh thô hay tọa độ (Zero-PII).
*   **Không tự merge PR #25 và không chạm checkout chính `E:/tuvi-master/vanmenh`.**

## Open Questions

*(Không còn câu hỏi mở chặn thiết kế. Ba thông số kỹ thuật trước đó đã được khóa theo yêu cầu tác giả và đưa thẳng vào phần Technical Plan & Non-Functional Requirements: ngưỡng vượt verifier thực nghiệm `>= 90%` & `0` ca bịa sao trên bộ đối kháng; hạn mức ngày Upstash mặc định `DAILY_LLM_CALL_LIMIT = 500` với `TTL = 30 ngày`; và tham số `includeAltSilos?: boolean` mặc định `false` trên `/api/chart/bundle`.)*

## Critical User Journeys (CUJs)

### CUJ 1: Người dùng biết giờ sinh đọc bài luận 6 chương liền mạch trên điện thoại (`PR A1`)
*   **Given:** Người dùng mở `/vi/east` trên điện thoại (`390x844` hoặc `360x800`), nhập đầy đủ ngày tháng năm sinh, giờ sinh, giới tính và nơi sinh (chế độ Nam Phái mặc định).
*   **When:** Trình duyệt gửi `POST /api/chart/bundle` và nhận `ReadingDocumentV2` trong gói phản hồi `<= 250 KB`.
*   **Then:**
    *   Trang hiển thị ngay Hero trục lá số rút từ dữ kiện thật + 2–3 điểm nổi bật + thanh nhảy 6 chương (`Bản thân`, `Nghề nghiệp`, `Tài–Điền`, `Tình cảm`, `Tật Ách`, `Vận trình năm`).
    *   Mỗi chương đọc liền mạch trong khoảng 150–250 từ, không lộ mã biên tập (`L2582`, `7.32`, `12.39`), không tự mâu thuẫn bằng câu thiếu nguồn khi đã có nội dung, và chương `Tình cảm` luôn có đối chiếu Bát Tự độc lập kể cả khi *Tân Biên* có 0 quy tắc khớp.
    *   Mỗi chương chỉ có đúng 1 ngăn kéo `Cơ sở & Nguồn (N quy tắc)` đóng mặc định; mở ra thấy đủ tên sách, mục, sao cư/mượn và điều kiện đổi hướng.
    *   Không có tràn ngang, không lỗi console, và thanh điều hướng chỉ hiển thị nhóm bề mặt lõi v1 (không hiện `Chọn Ngày Tốt`, `Audio`, `Poster`, `Chia sẻ`, `Hỏi Chuyên Gia` cũ hay `Lục Hào`).

### CUJ 2: Người dùng không biết giờ sinh đọc bài theo ngày và khảo giờ tùy chọn (`PR A1`)
*   **Given:** Người dùng nhập ngày sinh nhưng chọn *"Không biết giờ sinh"* (hoặc giờ chưa chắc chắn).
*   **When:** Hệ thống tải gói bảo toàn (`isInvariantBundle = true`) từ `POST /api/chart/bundle`.
*   **Then:**
    *   Người dùng vào thẳng `DateReading` hiển thị 3 trụ (Năm–Tháng–Ngày), quan sát Bát Tự 3 trụ (*Tử Bình Chân Thuyên*) và bối cảnh Bản Mệnh–Mùa sinh (*Tân Biên* II.16.1 & II.22) tính sẵn từ server; không suy diễn 12 cung hay tự chốt giờ.
    *   Bấm `Kiểm tra giờ sinh` mở `Khảo giờ sinh`; trả lời hoặc bỏ qua không tự nâng giờ ước tính thành giờ xác thực khi đổi URL hoặc tải lại trang.

### CUJ 3: Người dùng soi Toàn bàn 12 cung và xuất bản In A4 (`PR A1`)
*   **Given:** Người dùng đã có lá số đủ giờ sinh và chuyển sang chế độ `12 Cung`.
*   **When:** Người dùng bấm vào một cung bất kỳ (kể cả 5 cung ngoài mặc định như `Phụ Mẫu`, `Huynh Đệ`, `Tử Tức`, `Nô Bộc`, `Thiên Di`), đổi năm hạn hoặc bấm `In A4`.
*   **Then:**
    *   Ngăn kéo chi tiết cung hiển thị đúng dữ liệu quy tắc đã tính sẵn từ server (`fivePalaces` / `ReadingDocumentV2`), đồng nhất với bài luận 6 chương mà không tải thêm bộ giải luật trên trình duyệt.
    *   Bản `In A4` (`PrintFullDossier`) hiển thị bố cục gọn của cùng bài đọc 6 chương và lá số, không lặp 20 khung rào đón và không vỡ trang.

### CUJ 4: Người dùng tách Bát Tự độc lập và đối chiếu Hợp bàn (`PR A1`)
*   **Given:** Người dùng mở mục `Công cụ` từ thanh điều hướng v1.
*   **When:** Người dùng chọn `Bát Tự` hoặc `Hợp bàn`.
*   **Then:**
    *   Mục `Bát Tự` chỉ hiển thị phân tích Tứ Trụ từ cùng hồ sơ (không dính kèm tab `Gieo quẻ Lục Hào`).
    *   Mục `Hợp bàn` đối chiếu hai lá số gắn với hồ sơ hiện tại hoạt động đầy đủ và không chứa liên kết chết tới các công cụ đã ẩn.

### CUJ 5: Người dùng chuyển hệ phái ngoài Nam Phái (`Toàn Thư` / `Bắc Phái`) (`PR A1`)
*   **Given:** Người dùng đang xem lá số Nam Phái và đổi hệ phái sang `Toàn Thư` hoặc `Bắc Phái` trên thanh chọn phái.
*   **When:** Trình duyệt gọi lại `POST /api/chart/bundle` với `activeSilo` mới.
*   **Then:**
    *   `activeSheet` cập nhật đúng theo hệ phái đã chọn; bài đọc hiển thị rõ thông báo ranh giới nguồn (không trộn quy tắc *Tân Biên* Nam Phái sang phái khác) đồng thời vẫn giữ phần đối chiếu Bát Tự độc lập đã kiểm chứng và lối mở sang `Toàn bàn 12 cung`.

### CUJ 6: Người dùng chủ động bật diễn giải sâu bằng AI theo chương (`PR A2`)
*   **Given:** Người dùng đang đọc bài luận 6 chương tất định (đã tải tức thì từ `PR A1`) trên môi trường bật `ENABLE_LIVE_READING_LLM=true`.
*   **When:** Người dùng bấm nút tùy chọn *"Diễn giải sâu bằng AI"* tại một chương (ví dụ `Nghề nghiệp`).
*   **Then:**
    *   Trình duyệt gửi `POST /api/expert/reading-agent` kèm `enhanceToken` HMAC không PII (không bắt người dùng giải lại Turnstile).
    *   Nếu khớp cache Redis, câu chữ trả về dưới 200 ms; nếu gọi `Gemini 2.5 Flash`, server điền nhãn từ handle `[[S1]]`/`[[B_S2]]`/`[[P1]]`/`[[R1]]`, chạy `verifyReadingDraft` v2 (kiểm cả chính tinh, phụ tinh, Tứ Hóa, Tuần–Triệt), rồi hiển thị bản diễn giải trong vùng mở rộng của chương **mà không ghi đè hay làm nhảy vị trí cuộn của văn bản gốc**.
    *   Nếu Gemini timeout, sai schema, rớt verifier hoặc hết ngân sách ngày, giao diện giữ nguyên bản đọc tất định và thông báo ngắn gọn không làm đứt mạch đọc; hệ thống ghi 1 log JSON không PII kèm `X-Request-Id`.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

Kiến trúc mới tách dứt khoát giữa **lớp hiển thị trình duyệt (`apps/web`)**, **hợp đồng kiểu sạch không logic (`shared/contracts`)**, **bộ máy quy tắc & ghép văn tất định chỉ chạy trên server (`shared/engine`)**, và **tầng tăng cường AI có kiểm chứng tùy chọn (`api/_lib` trên route động sẵn có)**.

```mermaid
flowchart LR
  subgraph Web["Trình duyệt (apps/web · 0 KB bộ luật · 7 bề mặt lõi)"]
    UI["PlainReadingView / DateReading / 12 Cung / In A4"]
    OptAI["Nút tùy chọn: Diễn giải sâu bằng AI (PR A2)"]
  end

  subgraph API["Vercel Serverless (<= 12 functions · không tạo file mới trong api/)"]
    BundleAPI["POST /api/chart/bundle"]
    ExpertAPI["POST /api/expert/reading-agent"]
  end

  subgraph Engine["Server Engine (shared/engine · DAG 4 tầng không vòng lặp)"]
    Wasm["WASM Core (sovana-geo-time / kernel / solver)"]
    Rules["Tầng quy tắc (Tân Biên + Wave 3 + 5 cung + Bát Tự độc lập)"]
    Composer["Discourse Composer -> ReadingDocumentV2"]
  end

  subgraph AI["Đường ống AI 2 tầng (PR A2)"]
    HMAC["Xác thực HMAC enhanceToken (Zero-PII)"]
    Upstash["Upstash REST Cache (TTL 30d) + Mạch ngắt ngày (500/ngày)"]
    Gemini["Gemini 2.5 Flash (thinkingBudget: 0, responseSchema)"]
    Hydrator["Tokenized Handle Verifier v2 + Điền nhãn tất định"]
  end

  UI -->|"POST + Turnstile"| BundleAPI
  BundleAPI --> Wasm --> Rules --> Composer
  Composer -->|"<= 250 KB JSON + activeSheet + ReadingDocumentV2 + enhanceToken"| UI

  OptAI -->|"POST topic + packetHash + enhanceToken"| ExpertAPI
  ExpertAPI --> HMAC --> Upstash
  Upstash -->|"Cache hit (<200 ms)"| OptAI
  Upstash -->|"Cache miss & còn hạn mức"| Gemini --> Hydrator
  Hydrator -->|"Đạt kiểm chứng -> ghi Cache"| OptAI
  Hydrator -->|"Lỗi / timeout / vượt hạn mức -> giữ bản PR A1"| OptAI
```

### 1. Tầng `ADR-001` — Tách `shared/contracts/` vs `shared/engine/` và Khóa Hợp đồng Dữ liệu

Để cắt đứt đồ thị import vòng 4 chiều hiện tại (`tanBienExpandedRules` ↔ `tanBienWave3Rules` ↔ `topicEvidenceCore` ↔ `topicEvidenceExpandedTopics`) và ngăn Vite đóng gói nhầm bộ luật vào trình duyệt, thư mục `shared/` được tái cấu trúc thành **DAG 4 tầng một chiều**:

| Tầng | Thư mục | Được phép import | Quyền truy cập |
| :--- | :--- | :--- | :--- |
| **Tầng 0** | `shared/contracts/` | Chỉ TypeScript thuần (type, enum, hằng số nhỏ `< 5 KB`) | `apps/web/`, `api/`, `shared/engine/` |
| **Tầng 1** | `shared/engine/helpers/` | Chỉ Tầng 0 (`palaceHelpers.ts`, `baziHelpers.ts`) | Chỉ `api/` và `shared/engine/` |
| **Tầng 2** | `shared/engine/rules/` | Chỉ Tầng 0 + Tầng 1 (`pairReadings.ts`, `tanBienExpandedRules.ts`, `tanBienWave3Rules.ts`, `fivePalacesRules.ts`, `baziZbzqEvaluators.ts`) | Chỉ `api/` và `shared/engine/` |
| **Tầng 3** | `shared/engine/composer/` | Tầng 0–2 (`topicEvidenceCore.ts`, `topicEvidenceExpandedTopics.ts`, `discourseComposer.ts`, `readingDocumentBuilder.ts`) | Chỉ `api/` |

Ràng buộc kiểm tự động trong test tĩnh (`bundle-security.test.ts` hoặc test ranh giới mới): **cấm mọi tệp trong `apps/web/src/` import từ `shared/engine/`** (và giữ các tệp re-export tương thích tạm thời ở `shared/*.ts` chỉ trỏ sang server nếu test backend cần, nhưng cấm trình duyệt chạm vào).

Bốn hợp đồng khóa trong `shared/contracts/`:

1.  **`ReadingDocumentV2` (`shared/contracts/readingDocument.ts`):**
    *   `schemaVersion: '2.0.0'`
    *   `ruleVersion: string` (mã phiên bản bộ luật, dùng làm muối khóa cache Redis ở `PR A2`)
    *   `mode: 'full_6_chapters' | 'date_only'`
    *   `silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh'`
    *   `siloBoundaryNoteVi?: string` (hiện khi `silo !== 'nam-phai'`)
    *   `hero: HeroSummaryV2` (`headlineVi`, `subtitleVi`, `keyTakeawaysVi: string[]` 2–3 ý khớp chương, `chartBasisMetaVi`)
    *   `chapters: ChapterDocumentV2[]` (đủ 6 chương theo thứ tự cố định: `ban-than`, `nghe`, `tai-dien`, `tinh-cam`, `tat-ach`, `theo-nam`)
        *   Mỗi `ChapterDocumentV2` gồm: `id`, `titleVi`, `topic?: GroundedReadingTopic`, `hasTuViRules: boolean`, `hasBaziCrossCheck: boolean`, `leadParagraphVi` (nhận định trục gộp nhóm Thuận/Cản, phân biệt sao cư thật với sao mượn/chiếu), `practicalImplicationVi`, `culturalScopeNoteVi?` (riêng `tat-ach`), `baziBlock?: ChapterBaziBlockV2` (`verdict`, `verdictLabelVi`, `summaryVi`, `practicalShiftVi`, `dieuHauNoteVi?`), `abstentionVi?` (chỉ có khi cả Tử Vi lẫn Bát Tự đều không có dữ kiện), `provenance: ChapterProvenanceDrawerV2` (`ruleCount`, `rules[]`, `baziBasis?`, `supportingExcerpts[]`), `packetHash?: string` (Zero-PII SHA-256 dùng cho nút nâng cấp AI `PR A2`).
    *   `dateReading?: DateReadingV2` (tính sẵn cho ca thiếu giờ: 3 trụ Năm–Tháng–Ngày, `dayOnlyBazi`, `tanBienBirthContext`)
    *   `palaceDetailsByBranch: Record<number, PalaceReadingDetailV2>` (đủ 12 cung gồm cả 5 cung ngoài mặc định — cấp dữ liệu trực tiếp cho `PalaceEditorialSheet` / `PalaceDetailContent`, loại bỏ `fivePalacesSourceReadings.ts` 167,5 KB ở trình duyệt)
    *   `tanBienBirthContext?: TanBienBirthContextV2` (Mùa sinh II.16.1 & Nạp Âm II.22)
    *   `methodologyFooterVi: string` (1 ghi chú phương pháp duy nhất cuối trang)
2.  **`ReadingDraftV2` (`shared/contracts/groundedReadingTypes.ts`):**
    *   `schemaVersion: '2.0.0'`, `topic`, `narrativeParagraphVi`, `practicalImplicationVi`, `crossCheckBridgeVi?`, `declaredPolarity: CrossCheckVerdict | 'tuvi_only' | 'bazi_only'`, `usedHandleIds: string[]`.
    *   Các trường cơ sở nguồn (`placementVi`, `flipConditionVi`, `citedRuleIds`, `citedSourceIds`) do **server tự sinh hoàn toàn từ gói bằng chứng** thay vì để LLM tự chép.
3.  **`BirthInputV2` (`shared/contracts/birthInput.ts`):**
    *   Dùng chung cho Web và Design Doc B (`PR B` MCP): `{ date: 'YYYY-MM-DD', time?: 'HH:MM', hourCertaintyMode?: 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN', gender: 'male' | 'female', timezoneOffsetMinutes?: number, latitude?: number, longitude?: number, locationName?: string, timeMode?: 'civil' | 'true-solar', activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh', targetYear?: number }`, kèm bộ chuẩn hóa chấp nhận ngược các định dạng cũ (`year/month/day/hour/minute`, `birth.utcIso`).
4.  **Danh mục `vanmenh://` (`shared/contracts/corpusRegistry.ts`):**
    *   Khai báo chuẩn URI sạch cho trích đoạn (`vanmenh://excerpts/{id}`) và quy tắc đã kiểm định (`vanmenh://rules/{id}`), kèm danh sách chặn cứng (`II.11.*`, `II.13.3.46`, `III.3.2.16–18`) và tuyệt đối không phơi tệp `kb/vanmenh_rules.json` thô.

### 2. Tầng `PR A1` — Luận giải Web v2, Viết lại Wave 3, Cắt Tải Bundle & Dọn 7 Bề Mặt Lõi

#### 2.1 Mở khóa Bát Tự độc lập & Sửa lỗi tự mâu thuẫn hai chương
*   Trong `shared/engine/composer/topicEvidenceCore.ts`: gỡ điều kiện chặn không cho đánh giá Bát Tự khi `matchedRules.length === 0`. Khi `hourKnown && bazi` tồn tại (kể cả trên hệ phái `toan-thu` hoặc `bac-phai-phi-tinh`), vẫn gọi bộ đánh giá *Tử Bình Chân Thuyên* + *Cùng Thông Bảo Giám* tương ứng chủ đề; nếu Tử Vi Nam Phái có 0 quy tắc khớp thì gán `tuviDirection = 'undetermined'`, `verdict = 'thieu_can_cu'` nhưng vẫn xuất đầy đủ `baziSummaryVi`, `practicalShiftVi`, `dieuHauNoteVi` và `baziSourceVi`.
*   Sửa đồng thời lỗi tự mâu thuẫn ở `Bản thân` và `Nghề`: bỏ danh sách lọc hẹp `SELF_STRUCTURAL_BG_SECTIONS` và `CAREER_CROSS_PALACE_SECTIONS`; cờ `abstentionVi` chỉ xuất hiện khi `matchedRules.length === 0 && !baziBlock && !structuralFallback`.

#### 2.2 Viết lại 42 quy tắc Wave 3 bằng tiếng Việt tự nhiên
*   Vì `shared/engine/rules/tanBienWave3Rules.ts` không còn bị ép nhét vào bundle trình duyệt (`< 20 KB`), viết lại đầy đủ cả 42 quy tắc sang câu tiếng Việt trọn vẹn, rõ chủ ngữ–vị ngữ, giữ nguyên điều kiện khớp, cung/chi/sao, đắc/hãm và mã mục gốc *Tân Biên*, xóa sạch mọi ký hiệu biên tập nội bộ (`L2582 sót chữ`, `7.32 đảo cực`, `tách 12.39`, cụm rút gọn dưới 30 ký tự).
*   Bổ sung unit test kiểm quét toàn bộ đầu ra của 42 quy tắc không chứa mẫu ký hiệu nội bộ hay câu cụt.

#### 2.3 Bộ ghép văn tất định Kiểu A (`discourseComposer.ts`)
*   **Hero dữ kiện thật:** Tổng hợp 1 câu trục từ `Mệnh` (sao cư thật hay Vô Chính Diệu mượn sao, đắc/hãm, Tuần–Triệt), `Thân` cư cung nào, quan hệ `Mệnh–Cục` & mùa sinh, rồi rút 2–3 điểm nổi bật trực tiếp từ các chương có tín hiệu rõ nhất. Gỡ bỏ bảng mô tả tĩnh 14 sao `readingCopy.ts`.
*   **Mạch 6 chương (150–250 từ/chương, ~1.000–1.500 từ toàn bài):**
    1.  Phân cụm các quy tắc khớp của chương thành 2 nhóm: `favorable` (`direction === 'steady'`) và `friction` (`direction === 'friction'`), sắp ưu tiên quy tắc **sao cư thật** trước **sao mượn/chiếu** và **cung liên quan** (`Tam hợp`/`Xung chiếu`).
    2.  Ghép thành 1 đoạn dẫn mạch (`leadParagraphVi`) dùng cầu nối tương phản rõ ràng khi vừa có cát tinh/Hóa Lộc vừa có sát tinh/Tuần–Triệt/Hóa Kỵ (ví dụ: *"Nền tảng công việc có điểm tựa từ..., nhưng cần tính trước lực cản do..."*), không tách thành 5–7 thẻ nhỏ.
    3.  Ghép 1 đoạn `practicalImplicationVi` gọn, bỏ câu rào đón pháp lý lặp trong từng quy tắc (chuyển về 1 `methodologyFooterVi` duy nhất ở chân trang; riêng `Tật Ách` giữ 1 ghi chú văn hóa không chẩn đoán).
    4.  Đính kèm 1 khối `baziBlock` (cùng hướng / khác hướng / thiếu căn cứ + Điều Hậu nếu có).
    5.  Gom toàn bộ dẫn chứng, tên sách/mục, `placementVi`, `flipConditionVi`, và trích đoạn vào **đúng 1 ngăn kéo `provenance`** đóng mặc định ở cuối chương (`"Cơ sở & Nguồn (N quy tắc)"`).
*   **Đồng bộ 4 module đọc:** `PlainReadingView.tsx` chỉ render `bundle.readingDocument`; `DateReading` render `bundle.readingDocument.dateReading`; `PalaceEditorialSheet` / `PalaceDetailContent` đọc `bundle.readingDocument.palaceDetailsByBranch[branchIndex]`; `PrintFullDossier.tsx` in thẳng từ `bundle.readingDocument`; `HourSourceCheck` gọi so sánh ứng viên nhẹ không kéo bộ luật lên client (hoặc nhận bản tóm tắt so sánh từ server trong API khảo giờ hiện có).

#### 2.4 Cắt tải `/api/chart/bundle` (`~773 KB -> <= 250 KB`)
Trong `api/_lib/bundle.ts` và `api/chart/bundle.ts`:
*   **Giữ nguyên `activeSheet`** (bảo toàn 131 điểm tham chiếu UI & test).
*   **Bỏ khỏi phản hồi mặc định:** `namPhaiSheet`, `toanThuSheet`, `bacPhaiSheet` (chỉ trả lại khi request gửi rõ `includeAltSilos: true`, mặc định `false`); `domainSections` (đặt `[]` khi `!includeXray`); `allProvenanceChips` (chỉ tính và trả khi `includeXray: true`, mặc định `false`); `liuyao` và `numerology`/`convergence` giữ dạng nhẹ hoặc bỏ khi Web không yêu cầu (riêng `expertReport.palaceScores` vẫn giữ cho `PalaceEditorialSheet`).
*   **Đính `readingDocument: ReadingDocumentV2`** (~25–40 KB) và cắt bỏ `packet.facts[]` thô khỏi bản `groundedReadings` trả về trình duyệt (chỉ giữ tóm tắt/mã nguồn khi cần tương thích ngược, hoặc trả đầy đủ khi `includeDebugFacts: true`).
*   Thêm test khẳng định kích thước JSON serialized của phản hồi mặc định `POST /api/chart/bundle` luôn `<= 250 KB`.

#### 2.5 Dọn giao diện Web v1 về đúng 7 bề mặt lõi
*   `StudioShell.tsx`: Giữ bộ chuyển chính `Luận giải` | `12 Cung`; menu `Công cụ` chỉ chứa `Bát Tự`, `Hợp bàn`, `Khảo giờ sinh`; menu hồ sơ/tiện ích chứa `Hồ sơ đã lưu`, `Từ điển Hán-Việt`, cài đặt cỡ chữ/giao diện, liên kết `/agents`; gỡ nút bật/tắt `Audio` (`sacredAudio`).
*   `EastStudioWorkspace.tsx` & `PalaceEditorialSheet.tsx`: Gỡ nút `Hỏi Chuyên Gia` dưới bàn 12 cung, gỡ lối mở `LiveReadingInspector` (`6 Chương Sâu`), gỡ nút `Poster PNG`, `Chia sẻ link`, `Copy AI Master Prompt` và nút `Scholarly X-Ray` công khai (chỉ bật X-Ray khi URL có `?xray=1` cho kiểm tra kỹ thuật).
*   `ExtendedToolsTab.tsx` & `BaziLiuyaoPanel.tsx`: Gỡ tab `Chọn Ngày Tốt` (`TrachNhatTab`) và `Hỏi Chuyên Gia` (`ExpertQaTab`); tách `BaziLiuyaoPanel` để trên Web chỉ hiển thị chế độ `Bát Tự` (không hiển thị giao diện `Gieo quẻ Lục Hào`, giữ nguyên hàm backend `cast_liuyao_iching` cho MCP).
*   `App.tsx`: Giữ nguyên lazy route `/en/west` (0 KB vào bundle Đông phương) và không gắn quảng bá trên thanh điều hướng chính.

### 3. Tầng `PR A2` — Tokenized Entity Handles, Verifier v2, Gemini 2.5 Flash, Upstash Cache & Telemetry

#### 3.1 Tokenized Entity Handles & Điền nhãn tất định (`readingEntityCatalog.ts` + `readingVerifierV2.ts`)
Thay vì để LLM tự gõ tên sao/cung bằng tiếng Việt rồi dùng 360 dòng regex đoán mò, server dựng một **bảng từ điển khép kín** từ `ReadingEvidencePacket` trước khi gọi model:
*   `[[S1]]..[[Sn]]`: sao cư thật trong phạm vi chương (bao quát đủ **14 chính tinh + ~30 phụ tinh/cát–sát tinh cốt lõi + 4 Tứ Hóa + Tuần Trung/Triệt Lộ**, kèm độ sáng đã xác thực, ví dụ `[[S1]]` → `Thái Âm (Miếu)`).
*   `[[B_S1]]..[[B_Sk]]`: sao mượn từ cung đối (`[[B_S1]]` → `Thiên Cơ (mượn từ cung đối Thiên Di)`). Nhờ mã `B_` cố định, LLM không thể biến sao mượn thành sao cư thật.
*   `[[P1]]..[[Pm]]`: cung và địa chi được phép nhắc (`[[P1]]` → `cung Quan Lộc tại Thìn`).
*   `[[R1]]..[[Rr]]`: mã mục nguồn đã khớp (`[[R1]]` → `Tân Biên II.8.4`).
*   `[[BZ1]]..[[BZk]]`: thực thể Bát Tự đã xác thực (Nhật Chủ, Thập Thần, hành Điều Hậu).

Khi nhận JSON `ReadingDraftV2` từ `Gemini 2.5 Flash`, `verifyReadingDraftV2` thực hiện đúng **4 bước chặt**:
1.  **Kiểm lược đồ & handle khép kín:** Mọi token `[[...]]` trong văn bản phải nằm trong bảng của gói; từ chối ngay nếu có token lạ hoặc `narrativeParagraphVi` rỗng.
2.  **Quét thực thể trần (Bare-Entity Scan):** Tạm rút hết các token `[[...]]` hợp lệ ra khỏi chuỗi, rồi quét phần chữ còn lại bằng từ điển đầy đủ (**14 chính tinh + ~30 phụ tinh + 4 Tứ Hóa + Tuần/Triệt + 12 cung + 12 địa chi**, trừ tên hệ thống `"Tử Vi"`, `"Bát Tự"`). Mọi tên sao/cung/chi xuất hiện trần ngoài handle đều bị chặn — khóa hoàn toàn lỗ hổng bịa phụ tinh mà không chặn nhầm từ tiếng Việt thông thường (`"bình lặng"`, `"chắc chắn"`, `"hài hòa"`).
3.  **Kiểm chiều đối chiếu, khớp sao–cung & ranh giới mượn sao:** `declaredPolarity` phải khớp `packet.crossCheck?.verdict` và chiều quy tắc; mọi cụm gắn sao với cung (`[[S*]]` đi kèm `đóng tại`/`cư tại`/`tọa thủ`/`ở` + `[[P*]]`) phải khớp chính xác cung thực tế của `[[S*]]` trong bảng handle (từ chối mọi cặp sao–cung lệch như `[[S1]] đóng tại [[P2]]` trước khi điền nhãn); đồng thời cấm cụm chỉ cư trú trực tiếp (`đóng tại`, `cư tại`, `tọa thủ`) gắn ngay sát handle sao mượn `[[B_S*]]`.
4.  **Lưới an toàn hẹp & Điền nhãn tất định:** Chặn chẩn đoán y khoa, mã nguồn thiếu (`III.3.2.16–18`), mục bị chặn (`II.11.*`, `II.13.3.46`), khẳng định định mệnh cực đoan (`chắc chắn ly hôn`, `100%`, `đoản mệnh`), và dấu hiệu prompt injection; cuối cùng thay từng `[[...]]` bằng nhãn tiếng Việt chuẩn để tạo văn bản cuối.

#### 3.2 Gọi Gemini 2.5 Flash, Xác thực `enhanceToken`, Upstash Cache & Mạch ngắt Ngân sách
*   **Không thêm Vercel function mới:** Tái sử dụng `POST /api/expert/reading-agent` trong `api/expert/[action].ts` (gỡ nhánh chết `deep-read` cùng tệp `api/_lib/deepRead.ts` và `createRagflowSourceRetriever`).
*   **Xác thực Zero-PII bằng HMAC `enhanceToken`:** Khi `ENABLE_LIVE_READING_LLM === 'true'`, `POST /api/chart/bundle` (đã qua Turnstile và same-origin check) ký `enhanceToken = base64url({ v: 2, chartSha256, topicHashes: Record<topic, packetHash>, exp }).hmacSha256` (TTL 15 phút, bằng `ENHANCE_TOKEN_SECRET`, tuyệt đối không chứa tên hay ngày sinh), trong đó `packetHash` được tính nhất quán trên cấu trúc chuẩn hóa không phụ thuộc `packet.facts[]` (hoặc `/api/chart/bundle` chỉ đính kèm gói chứng cứ rút gọn khớp đúng `topicHashes[topic]` khi bật AI, hoặc trình duyệt gọi `/api/expert/reading-agent` bằng `{ topic, enhanceToken, wireEvidencePayload }` đã được chuẩn hóa trùng khớp hoàn toàn với hash server ký) để chống gửi gói giả mạo mà không mâu thuẫn với việc lược `packet.facts[]` khỏi mặc định và không bắt giải lại Turnstile.
*   **Dùng chung tầng Upstash REST (`api/_lib/upstashRest.ts`):** Tách logic gọi `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (timeout `1.500 ms`, không cài thêm SDK ngoài) ra khỏi `api/_lib/rateLimit.ts` để dùng chung cho:
    *   **Cache bài diễn giải:** Khóa `vm:read:v2:${RULE_VER}:${PROMPT_VER}:${topic}:${packetHash}`, `EX 2592000` (30 ngày).
    *   **Mạch ngắt ngân sách hằng ngày:** Khóa `vm:llm:daily:${YYYY-MM-DD}`, tăng nguyên tử bằng `INCR` + `EXPIRE 90000`, so với `DAILY_LLM_CALL_LIMIT` (mặc định `500` lượt gọi cache-miss/ngày). Hết hạn mức hoặc Redis không sẵn sàng khi gọi live sẽ tự rơi về bản đọc tất định (`fallbackReason: 'quota_exceeded'`).
*   **Bộ gọi `Gemini 2.5 Flash` (`api/_lib/geminiReadingClient.ts`):** Gọi REST `generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` với `thinkingConfig: { thinkingBudget: 0 }`, `responseMimeType: 'application/json'`, `responseSchema` của `ReadingDraftV2`, timeout `8.000 ms`, chỉ kích hoạt khi `ENABLE_LIVE_READING_LLM === 'true' && !process.env.VITEST && process.env.NODE_ENV !== 'test'`.
*   **UX không nhảy chữ:** Trong `PlainReadingView.tsx`, bài đọc tất định của `PR A1` luôn giữ nguyên làm nền ổn định. Nếu `bundle.aiEnhancementAvailable === true`, mỗi chương đủ điều kiện hiển thị nút tùy chọn nhẹ *"Diễn giải sâu bằng AI"*. Khi bấm, kết quả hiển thị trong khung mở rộng bổ sung ngay dưới nút (hoặc chế độ chuyển đổi do người dùng bấm) — không bao giờ tự thay đoạn văn khi người dùng đang cuộn đọc.

#### 3.3 Nạp lười từng tệp dữ liệu & Quan sát vận hành Zero-PII
*   Trong `api/_lib/data.ts`: tách `ensureServerDataReady()` thành `ensureGeoTimeReady()`, `ensureKernelReady()`, `ensureSolverReady()`, `ensureKbRulesReady()`, `ensureRectificationReady()`, `ensureZhouyiReady()` (giữ `ensureServerDataReady()` gọi tổng hợp để tương thích ngược). Tuyến `/api/expert/reading-agent` và các route nhẹ không còn phải đọc tệp `kb/vanmenh_rules.json` (2,51 MB) khi khởi động lạnh.
*   Tạo `api/_lib/telemetry.ts`: gắn header `X-Request-Id` trên mọi phản hồi API và phát đúng 1 dòng JSON không PII cho mỗi lần lập lá số / nâng cấp AI (`requestId`, `route`, `topic`, `packetHash`, `tierAttempted`, `tierSucceeded`, `cacheStatus`, `verifierOk`, `violationCodes`, `wasmColdStart`, `durationMs`, `payloadBytes`, `rateLimitBackend`).

--------------------------------------------------------------------------------

## Alternatives Considered

### Alternative A: Giữ chuỗi AI 3 tầng xuyên đám mây (`Gemini 2.5 Flash` → `CF Worker vanmenh-ai` → Tất định)
*   **Pros:** Về lý thuyết có thêm một tầng dự phòng LLM khi Gemini gặp lỗi mạng hoặc chạm hạn mức.
*   **Cons:** Endpoint `/ai/synthesize` của `workers/vanmenh-ai` bắt buộc Turnstile từ trình duyệt (trả HTTP 403 khi gọi từ Vercel serverless), giới hạn cứng `15 req/60s` theo `CF-Connecting-IP` (dẫn tới lỗi 429 toàn cục khi nhiều người dùng đi qua chung IP NAT egress của Vercel), cắt thân yêu cầu ở 16 KB, cắt `chartSummary` ở 6.000 ký tự, gãy JSON ở trần `max_tokens: 780`, và `caches.default` không lưu được trên tên miền `*.workers.dev`. Hơn nữa, tab `Hỏi Chuyên Gia` cũ đã bị ẩn khỏi Web v1.
*   **Reason for Rejection:** Rejected by author: bổ sung khóa đồng bộ deploy giữa hai đám mây và tăng độ trễ chỉ để rơi về bản tất định; mô hình 2 tầng (`Gemini 2.5 Flash` + Upstash Redis → Bộ ghép văn tất định `PR A1`) loại bỏ hoàn toàn điểm nghẽn 429 liên đám mây.

### Alternative B: Xóa `activeSheet` và giữ 3 bản sao `namPhaiSheet`/`toanThuSheet`/`bacPhaiSheet`
*   **Pros:** Đổi hệ phái trên giao diện không cần gửi lại một request tới `/api/chart/bundle`.
*   **Cons:** `activeSheet` đang có 131 điểm tham chiếu trong mã nguồn (21 component giao diện sản phẩm và ~100 tệp test), còn 3 trường bản sao phái kia có **0** điểm đọc ở giao diện React vì thao tác chuyển phái hiện tại đã gọi lại `/api/chart/bundle`.
*   **Reason for Rejection:** Rejected by author: giữ `activeSheet` và tắt mặc định 3 bản sao phái thừa (`includeAltSilos = false`) cắt tải mạng sâu hơn với mức xáo trộn mã nguồn tối thiểu.

### Alternative C: Tự động thay thế văn bản bài đọc ngay khi AI chạy nền hoàn tất (Auto-Swap Mid-Read)
*   **Pros:** Người dùng tự động nhận bản văn AI mà không phải nhấn thêm nút.
*   **Cons:** Sau 2–6 giây kể từ lúc trang mở, việc ghi đè lại toàn bộ đoạn văn làm nhảy thanh cuộn khi người dùng đang đọc dở trên điện thoại và tạo cảm giác kết quả lá số vừa thay đổi bất thường.
*   **Reason for Rejection:** Rejected by author: giữ bài đọc tất định Kiểu A (`PR A1`) ổn định tức thì làm nền mặc định; bản diễn giải AI ở `PR A2` chỉ mở khi người dùng chủ động bấm theo chương và hiển thị bổ sung mà không ghi đè nội dung đang đọc.

### Alternative D: Vá mở rộng bộ regex `verifyReadingDraft` (360 dòng) thay vì dùng Tokenized Entity Handles
*   **Pros:** Giữ nguyên cấu trúc JSON `ReadingDraft` `1.0.0`, không cần thêm lớp bảng tra handle và bước điền nhãn.
*   **Cons:** Regex tiếng Việt tự do vừa báo lỗi giả trên 70–90% câu tự nhiên (`"bình lặng"`, `"chắc chắn"`, `"Trong Tử Vi..."`, `"không thay thế việc chẩn đoán"`) vừa chỉ quét 14 chính tinh nên bỏ lọt hoàn toàn hành vi bịa ~30 phụ tinh, Tứ Hóa và Tuần–Triệt.
*   **Reason for Rejection:** Rejected by author: cơ chế Tokenized Entity Handles (`[[S*]]`, `[[B_S*]]`, `[[P*]]`, `[[R*]]`, `[[BZ*]]`) kết hợp quét thực thể trần và điền nhãn tất định trên server khóa chặt toàn bộ hệ sao mà vẫn để LLM viết câu tiếng Việt tự nhiên.

### Alternative E: Soạn thêm quy tắc luận giải *Toàn Thư* và *Bắc Phái* ngay trong `PR A1`
*   **Pros:** Tăng độ phủ lời luận cho 2 hệ phái ngoài Nam Phái ngay ở đợt đầu.
*   **Cons:** Trộn việc soạn hàng trăm quy tắc học thuật mới vào cùng PR dọn 616 KB engine trình duyệt và nén bundle làm phình kích thước diff, dễ lặp lại tình trạng văn nén cụt của Wave 3 và kéo chậm ngày lên Live v1.
*   **Reason for Rejection:** Rejected by author: chỉ mở khóa Bát Tự độc lập đã kiểm định trong `PR A1` (~30 dòng sửa), tách việc soạn thêm quy tắc đa phái sang đợt chuyên đề sau khi hoàn tất hợp nhất kiến trúc.

### Alternative F: Giữ toàn bộ tab phụ trên Web v1 hoặc gộp Web Reading v2 + AI + Remote MCP vào một PR lớn
*   **Pros:** Tránh phải cập nhật một số bài test E2E của các tab phụ; giảm số lần tạo PR.
*   **Cons:** Giữ lại tab lỗi HTTP 400 (`Hỏi Chuyên Gia`) và công cụ ngoài trọng tâm (`Chọn Ngày Tốt`, `Audio`, `Poster`, `Chia sẻ`, `Lục Hào`) làm loãng bản Live v1; còn gộp 60+ tệp Web/shared với giao thức MCP `2025-06-18` khiến việc review và khoanh vùng lỗi hồi quy không kiểm soát nổi.
*   **Reason for Rejection:** Rejected by author: thu gọn giao diện Web v1 về đúng 7 bề mặt lõi và tách thành 3 PR nối tiếp độc lập (`PR A1` → Live v1 → `PR A2` & `PR B`).

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Security & Privacy (Zero-PII & Anti-Abuse):**
    *   Mọi gói gửi tới Gemini, khóa/giá trị lưu trên Upstash Redis, `enhanceToken` HMAC, và bản ghi log `telemetry.ts` bị cấm tuyệt đối chứa `fullName`, ngày/giờ sinh thô, tọa độ hoặc `profileId` (kiểm bằng `findForbiddenPiiKeys` ở unit test).
    *   Giữ nguyên kiểm tra `bundle-security.test.ts`: 0 chuỗi cấm (`sovana-kernel`, `sovana-solver`, `sovana-geo-time`, `@vanmenh/kb`, `VM-CT-`, `VM-PT-`) trong mọi tệp thuộc `apps/web/dist/`.
    *   `ENABLE_LIVE_READING_LLM` mặc định `false` và bị khóa cứng trong môi trường `VITEST` / `NODE_ENV=test` để bộ test không bao giờ gọi API ngoài ý muốn.
    *   Lưu ý khi kiểm Vercel Preview trên điện thoại thật: bổ sung hostname Preview vào allowlist Turnstile (hoặc dùng khóa test cho Preview) trước khi thử trực tiếp trên máy thật.
*   **Performance & Platform Budgets:**
    *   Số lượng Vercel Serverless Functions trong `api/` giữ cứng `<= 12` (không tạo thêm tệp route nào dưới `api/`).
    *   Entry JS của `@vanmenh/web` `< 280.000 B`, `0` tệp `.map`, và `0 KB` mã nguồn từ `shared/engine/` lọt vào bundle trình duyệt.
    *   Phản hồi mặc định `POST /api/chart/bundle`: `<= 250 KB` JSON, `< 150 ms` warm latency; phản hồi nâng cấp AI `PR A2`: `< 200 ms` khi khớp cache Redis, timeout cứng `8.000 ms` khi gọi Gemini (`thinkingBudget: 0`).
*   **Rollout, Quality Gate & Rollback:**
    *   **Đợt 1 (`ADR-001` + `PR A1` → Live v1):** Chạy đủ `validate:data`, `typecheck`, `build`, kiểm kích thước entry JS & payload `<= 250 KB`, toàn bộ unit/integration tests, Playwright E2E + Axe 4 màn hình, CodeRabbit CLI; đẩy lên Vercel Preview để tác giả kiểm trên điện thoại thật rồi mới merge phát hành Live v1.
    *   **Đợt 2 (`PR A2` — Dark Launch → Canary → Enable):** Deploy lên production với `ENABLE_LIVE_READING_LLM=false`. Chạy bộ đánh giá thực nghiệm trên 20 lá số chuẩn + bộ thử đối kháng; chỉ bật `ENABLE_LIVE_READING_LLM=true` khi đạt **tỉ lệ vượt verifier lần đầu `>= 90%`** và **`0` ca bịa chính tinh/phụ tinh/Tứ Hóa/Tuần–Triệt/nhầm cung**.
    *   **Rollback nhanh:** Đặt `ENABLE_LIVE_READING_LLM=false` trên Vercel rồi redeploy bản production (hoặc tắt cờ động nếu dùng Edge Config) để đưa toàn bộ người dùng về bản đọc tất định `PR A1` mà không cần sửa mã nguồn.

--------------------------------------------------------------------------------

### Additional Resources

*   `docs/project/HANDOFF.md` — Mốc bàn giao PR #25 và trạng thái độ phủ Tân Biên 100% nhánh khả thi.
*   Design Doc B (`docs/designs/2026-12-16-remote-mcp-platform-v2.md`) — Thiết kế nền tảng Remote MCP v2 (`PR B`) dùng chung hợp đồng `ADR-001`.

### Future Improvements

*   **Đợt quy tắc đa phái (*Toàn Thư* & *Bắc Phái Phi Tinh*):** Xây bảng quy tắc khai báo tách biệt theo từng phái trên nền `shared/engine/rules/` sau khi `PR A1`/`PR A2` đã ổn định trên production.
*   **Bảo trì độc lập `workers/vanmenh-ai`:** Vá lỗi allowlist chủ đề `'Hạn năm & Hạn tháng'` (HTTP 400) và giới hạn 450 ký tự TTS khi nào có kế hoạch khôi phục tính năng hỏi đáp tương tác riêng.
*   **Quản trị chi phí & chất lượng AI tự động:** Tổng hợp định kỳ log JSON từ `telemetry.ts` để theo dõi tỉ lệ trúng cache Redis, mã lỗi verifier phổ biến nhất và độ trễ P95 của Gemini 2.5 Flash.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Kế hoạch dưới đây liệt kê trọn gói mọi tệp tạo mới, sửa đổi hoặc xóa bỏ theo đúng thứ tự triển khai 3 gói kế tiếp: **`ADR-001` (Khóa hợp đồng)** → **`PR A1` (Một nguồn sự thật, Đọc Web v2 & Mốc Live v1)** → **`PR A2` (Tokenized Verifier v2, Gemini 2.5 Flash, Upstash Cache & Telemetry)**. Không có tệp mới nào được thêm trực tiếp vào thư mục `api/` để giữ nguyên trần `12/12` Vercel functions.

### Target Files to Create / Modify / Delete

#### Gói 0 — `ADR-001`: Khóa Hợp đồng Dữ liệu & Ranh giới `shared/contracts/`

1.  **`shared/contracts/groundedReadingTypes.ts`** (**Create**; kế thừa & nâng cấp từ `shared/groundedReadingTypes.ts`)
    *   **Type / Scope:** Shared Contract Types (`< 5 KB`, browser-safe, 0 logic).
    *   **Proposed Changes:** Giữ các kiểu nền (`GroundedReadingTopic`, `CrossCheckVerdict`, `ReadingEvidencePacket`, `SourceExcerpt`), bổ sung `ReadingDraftV2` (`schemaVersion: '2.0.0'`, `narrativeParagraphVi`, `practicalImplicationVi`, `crossCheckBridgeVi?`, `declaredPolarity`, `usedHandleIds`), `EntityHandleEntry`, và `EnhanceTokenClaims` (Zero-PII).
2.  **`shared/contracts/readingDocument.ts`** (**Create**)
    *   **Type / Scope:** Shared Contract Types (browser-safe).
    *   **Proposed Changes:** Khai báo `ReadingDocumentV2`, `HeroSummaryV2`, `ChapterDocumentV2`, `ChapterBaziBlockV2`, `ChapterProvenanceDrawerV2`, `DateReadingV2`, `PalaceReadingDetailV2`, và `TanBienBirthContextV2` làm nguồn hiển thị duy nhất cho 4 module đọc Web và công cụ MCP ở Design Doc B.
3.  **`shared/contracts/birthInput.ts`** (**Create**)
    *   **Type / Scope:** Shared Contract Types (browser-safe).
    *   **Proposed Changes:** Khai báo `BirthInputV2` phẳng thống nhất (ngày, giờ tùy chọn, `hourCertaintyMode`, `timeMode`, `activeSilo`, `targetYear`, vị trí/múi giờ) và kiểu alias tương thích ngược cho cả Web lẫn Remote MCP (`PR B`).
4.  **`shared/contracts/corpusRegistry.ts`** (**Create**)
    *   **Type / Scope:** Shared Contract Constants (browser-safe).
    *   **Proposed Changes:** Khai báo cấu trúc URI `vanmenh://excerpts/{id}` và `vanmenh://rules/{id}`, quy ước mã chặn cứng (`II.11.*`, `II.13.3.46`, `III.3.2.16–18`) và ràng buộc không phơi `kb/vanmenh_rules.json` thô.
5.  **`shared/contracts/index.ts`** (**Create**)
    *   **Type / Scope:** Shared Contract Barrel.
    *   **Proposed Changes:** Re-export gọn toàn bộ kiểu từ 4 tệp hợp đồng trên; là điểm import duy nhất từ `shared/` được phép sử dụng trong `apps/web/src/`.
6.  **`shared/groundedReadingTypes.ts`** (**Modify**)
    *   **Type / Scope:** Backward-compatible Type Re-export.
    *   **Proposed Changes:** Chuyển thành thin re-export từ `shared/contracts/groundedReadingTypes.ts` để không làm vỡ các import hiện hữu ở test server trong quá trình chuyển tiếp.
7.  **`docs/architecture/ADR-001-reading-and-mcp-contracts.md`** (**Create**)
    *   **Type / Scope:** Architecture Decision Record.
    *   **Proposed Changes:** Ghi nhận chính thức ranh giới `shared/contracts/` vs `shared/engine/`, khóa phiên bản `ReadingDocumentV2`/`ReadingDraftV2`/`BirthInputV2`, và quy tắc tương thích với Design Doc B (`PR B`).

#### Gói 1 — `PR A1`: Server Engine DAG 4 Tầng, Wave 3 Tiếng Việt Tự Nhiên, Bundle Diet & Web v1 (7 Bề Mặt Lõi)

8.  **`shared/engine/helpers/palaceHelpers.ts`** & **`shared/engine/helpers/baziHelpers.ts`** (**Create**)
    *   **Type / Scope:** Server-Only Engine Tier 1 (chỉ import `shared/contracts/`).
    *   **Proposed Changes:** Tách toàn bộ hàm tiện ích thuần về sao, độ sáng, địa chi, Tam Hợp/Xung Chiếu/Lục Hợp/Hình–Hại–Phá, Tuần–Triệt và định dạng trụ Bát Tự ra khỏi `shared/topicEvidenceCore.ts` để cắt đứt chu trình import vòng 4 chiều.
9.  **`shared/engine/rules/pairReadings.ts`**, **`shared/engine/rules/auxiliaryRules.ts`**, **`shared/engine/rules/relationship.ts`**, **`shared/engine/rules/palaceContext.ts`**, **`shared/engine/rules/tanBienExpandedRules.ts`**, **`shared/engine/rules/baziZbzqEvaluators.ts`** (**Create / Move from `shared/*.ts`**)
    *   **Type / Scope:** Server-Only Engine Tier 2 (chỉ import Tầng 0 + Tầng 1, `0` import chéo giữa các tệp quy tắc).
    *   **Proposed Changes:** Chuyển lõi quy tắc từ `shared/*.ts` vào `shared/engine/rules/`, sửa phụ thuộc chỉ trỏ xuống `shared/engine/helpers/` và `shared/contracts/`. Giữ re-export mỏng ở `shared/*.ts` nếu test nội bộ cũ đang import (hoặc cập nhật trực tiếp test server sang `shared/engine/`).
10. **`shared/engine/rules/tanBienWave3Rules.ts`** (**Create / Rewrite from `shared/tanBienWave3Rules.ts`**)
    *   **Type / Scope:** Server-Only Engine Tier 2 (Wave 3 Natural Vietnamese Rewrite).
    *   **Proposed Changes:** Viết lại toàn bộ 42 quy tắc Wave 3 sang tiếng Việt đầy đủ ngữ pháp, giữ nguyên 100% điều kiện khớp, cung/chi/sao, đắc/hãm và mã mục *Tân Biên*, xóa sạch mọi ký hiệu biên tập nội bộ (`L2582 sót chữ`, `7.32 đảo cực`, `tách 12.39`, cụm rút gọn dưới 30 ký tự).
11. **`shared/engine/rules/fivePalacesRules.ts`** (**Create / Move from `apps/web/src/components/plain-reading/fivePalacesSourceReadings.ts`**)
    *   **Type / Scope:** Server-Only Engine Tier 2.
    *   **Proposed Changes:** Di chuyển bộ quy tắc 5 cung ngoài mặc định (`Phụ Mẫu`, `Huynh Đệ`, `Tử Tức`, `Nô Bộc`, `Thiên Di` — 167,5 KB) từ trình duyệt lên server để xuất vào `ReadingDocumentV2.palaceDetailsByBranch`.
12. **`shared/engine/composer/topicEvidenceCore.ts`** & **`shared/engine/composer/topicEvidenceExpandedTopics.ts`** (**Create / Refactor from `shared/topicEvidence*.ts`**)
    *   **Type / Scope:** Server-Only Engine Tier 3.
    *   **Proposed Changes:** Gỡ khóa chéo để luôn chạy đánh giá Bát Tự độc lập (*Tử Bình Chân Thuyên* + *Cùng Thông Bảo Giám*) kể cả khi *Tân Biên* có 0 quy tắc khớp (khắc phục lỗi trống chương `Tình cảm` ở 3/4 lá số thật) và khi ở hệ phái `toan-thu` / `bac-phai-phi-tinh`; giữ nguyên phân tách ranh giới hai hệ thống và trạng thái `verdict = 'thieu_can_cu'` khi chỉ có 1 vế.
13. **`shared/engine/composer/discourseComposer.ts`** (**Create**)
    *   **Type / Scope:** Server-Only Engine Tier 3 (Deterministic Discourse Composer — Kiểu A).
    *   **Proposed Changes:** Triển khai bộ ghép văn tất định cho 6 chương: phân cụm quy tắc khớp theo chiều Thuận/Cản và thứ tự ưu tiên *sao cư thật → sao mượn/chiếu → cung liên quan*; tạo 1 đoạn `leadParagraphVi` có cầu nối tương phản khi tín hiệu trái chiều; tạo 1 đoạn `practicalImplicationVi` không lặp rào đón pháp lý; giữ độ dài mục tiêu 150–250 từ/chương (~1.000–1.500 từ cả bài); gom toàn bộ mã sách, `placementVi`, `flipConditionVi` và trích đoạn vào đúng 1 đối tượng `provenance` cho mỗi chương.
14. **`shared/engine/composer/readingDocumentBuilder.ts`** (**Create**)
    *   **Type / Scope:** Server-Only Engine Tier 3.
    *   **Proposed Changes:** Lắp ráp `ReadingDocumentV2` hoàn chỉnh gồm: Hero sinh từ dữ kiện thật (Mệnh–Thân–Cục–Mùa sinh–độ sáng/Tuần–Triệt) + 2–3 điểm nổi bật đồng bộ với 6 chương; 6 chương từ `discourseComposer.ts` (sửa triệt để lỗi tự mâu thuẫn ở cả `Bản thân` lẫn `Nghề`); `dateReading` cho ca thiếu giờ (3 trụ + `dayOnlyBazi` + `tanBienBirthContext`); `palaceDetailsByBranch` cho đủ 12 cung; và 1 `methodologyFooterVi` duy nhất (giữ riêng `culturalScopeNoteVi` không chẩn đoán cho `Tật Ách`).
15. **`api/_lib/validation.ts`**, **`api/_lib/bundle.ts`**, **`api/chart/bundle.ts`** (**Modify**)
    *   **Type / Scope:** Server Chart Bundle Pipeline (`POST /api/chart/bundle`, 0 function mới).
    *   **Proposed Changes:** Bổ sung tham số tùy chọn `includeAltSilos?: boolean` (mặc định `false`), `includeXray?: boolean` (mặc định `false`), `includeDebugFacts?: boolean` (mặc định `false`). Khi gọi mặc định từ Web: giữ `activeSheet`, bỏ `namPhaiSheet`/`toanThuSheet`/`bacPhaiSheet`, đặt `domainSections: []` và `allProvenanceChips: []` (chỉ tính khi `includeXray: true`), gắn `readingDocument: ReadingDocumentV2`, và rút bỏ `packet.facts[]` thô khỏi `groundedReadings` trên đường truyền để tổng kích thước JSON phản hồi `<= 250 KB`.
16. **`api/_lib/readingEvidenceBuilder.ts`** & **`api/_lib/readingSourceExcerptsWave3.ts`** (**Modify**)
    *   **Type / Scope:** Server Evidence & Excerpt Adapters.
    *   **Proposed Changes:** Cập nhật import sang `shared/engine/` và đồng bộ trích đoạn hỗ trợ với văn bản Wave 3 đã viết lại.
17. **`apps/web/src/types/viewModels.ts`** & **`apps/web/src/lib/apiClient.ts`** (**Modify**)
    *   **Type / Scope:** Web API Client & ViewModel Contracts.
    *   **Proposed Changes:** Cập nhật `WebFullBundle` nhận `readingDocument: ReadingDocumentV2`, đánh dấu tùy chọn cho `namPhaiSheet`/`toanThuSheet`/`bacPhaiSheet`, và truyền cờ `includeXray` khi URL có `?xray=1`.
18. **Xóa 19 tệp bộ giải luật trùng lặp trên trình duyệt trong `apps/web/src/components/plain-reading/`** (**Delete**)
    *   **Files:** `annualFocusReadings.ts`, `annualScopeReading.ts`, `baziCrossCheck.ts`, `careerRelationshipSourceReadings.ts`, `careerSourceComparison.ts`, `continuousReadingChapters.ts`, `fivePalacesSourceReadings.ts`, `groundedNote.ts`, `menhThanReading.ts`, `palaceGuide.ts`, `plainVietnameseTranslator.ts`, `readingCopy.ts`, `relationshipAdvice.ts`, `relationshipSourceComparison.ts`, `reviewedTopicContext.ts`, `selfFocusReadings.ts`, `selfSourceReading.ts`, `wealthSourceReadings.ts`, `LifeCardSheet.tsx`.
    *   **Rationale:** Loại bỏ hoàn toàn ~616 KB bộ tính quy tắc trùng lặp phía trình duyệt và mô tả Hero tĩnh 14 sao; mọi logic luận giải chỉ còn một nguồn sự thật duy nhất trên server.
19. **`apps/web/src/components/plain-reading/PlainReadingView.tsx`**, **`plainReading.css`**, **`candidateBirthTimeComparison.ts`**, **`index.ts`** (**Modify**)
    *   **Type / Scope:** Web Reading Module (Thin Renderer).
    *   **Proposed Changes:** Viết lại `PlainReadingView.tsx` chỉ nhận `bundle.readingDocument` (không import bất kỳ tệp nào từ `shared/engine/`): dựng Hero dữ kiện thật + 2–3 điểm nổi bật + thanh nhảy 6 chương + 6 chương liền mạch Kiểu A với đúng 1 `<details>` `Cơ sở & Nguồn (N quy tắc)` ở cuối mỗi chương + 1 ghi chú phương pháp ở chân trang; dựng `DateReading` từ `readingDocument.dateReading`. Rút gọn `candidateBirthTimeComparison.ts` chỉ so sánh dữ kiện `activeSheet` thuần mà không kéo bộ luật.
20. **`apps/web/src/components/studio/PalaceDetailContent.tsx`**, **`apps/web/src/components/palace-editorial/DualLayerPalaceSheet.tsx`**, **`apps/web/src/components/PalaceEditorialSheet.tsx`**, **`apps/web/src/components/PrintFullDossier.tsx`**, **`apps/web/src/components/HourSourceCheck.tsx`**, **`apps/web/src/components/expert/ReadingGuide.tsx`**, **`apps/web/src/lib/hanVietGlossary.ts`** (**Modify**)
    *   **Type / Scope:** Web Reading Consumers & Cross-Module Parity.
    *   **Proposed Changes:** Chuyển toàn bộ 7 component tiêu thụ `plain-reading/*` sang đọc `bundle.readingDocument.palaceDetailsByBranch` và `bundle.readingDocument` từ server; dọn nút `Poster PNG`, `Chia sẻ link`, `Copy AI Master Prompt`, và nút `X-Ray` công khai trên `PalaceEditorialSheet.tsx` (chỉ bật X-Ray theo `?xray=1`); chỉnh `PrintFullDossier.tsx` in gọn bố cục 6 chương Kiểu A.
21. **`apps/web/src/components/studio/StudioShell.tsx`**, **`apps/web/src/east/EastStudioWorkspace.tsx`**, **`apps/web/src/east/EastApp.tsx`**, **`apps/web/src/components/expert/ExtendedToolsTab.tsx`**, **`apps/web/src/components/BaziLiuyaoPanel.tsx`**, **`apps/web/src/lib/urlState.ts`** (**Modify**)
    *   **Type / Scope:** Web v1 Surface Hygiene (7 Core Surfaces).
    *   **Proposed Changes:** Khóa giao diện Web v1 về đúng 7 bề mặt lõi (`Luận giải 6 chương + Đọc theo ngày`, `12 Cung + In A4`, `Bát Tự`, `Hợp bàn`, `Khảo giờ`, `Hồ sơ + Từ điển Hán-Việt`, `/agents`). Ẩn khỏi UI Web: `Chọn Ngày Tốt` (`TrachNhatTab`), `Hỏi Chuyên Gia` cũ (`ExpertQaTab`), `6 Chương Sâu` (`LiveReadingInspector`), `Gieo quẻ Lục Hào` (tách `BaziLiuyaoPanel` chỉ dựng Bát Tự trên Web), nút `Audio` nền, `Poster PNG`, `Chia sẻ link`; chuẩn hóa redirect an toàn trong `urlState.ts` khi người dùng mở lại URL cũ có `tab=chon-ngay` hoặc `hoi-chuyen-gia`. Giữ nguyên `/en/west` trong `App.tsx`.
22. **`apps/web/tests/fixtures/mockBundle.ts`**, **`apps/web/tests/fixtures/candidate-time-*.json`**, **Web Unit/E2E Tests & Server Tests (`PR A1`)** (**Modify / Create**)
    *   **Type / Scope:** Test Suites & Regression Locks.
    *   **Proposed Changes:**
        *   Cập nhật `mockBundle.ts` và 5 tệp `candidate-time-*.json` có đầy đủ `readingDocument: ReadingDocumentV2`.
        *   Chuyển các bài test quy tắc từng import `apps/web/src/components/plain-reading/*` sang test trực tiếp `shared/engine/` trên server (giữ 100% độ phủ hồi quy quy tắc, không xóa test chỉ để xanh).
        *   Cập nhật test UI/E2E cho các tab đã ẩn theo quyết định sản phẩm v1 (ghi rõ hạng mục đã ẩn), bổ sung test cho 7 bề mặt lõi, test ranh giới cấm `apps/web/src/` import `shared/engine/`, test kích thước phản hồi `/api/chart/bundle <= 250 KB`, test 0 ký hiệu nội bộ ở Wave 3, test độ dài chương & đúng 1 `<details>` nguồn/chương, và test Bát Tự độc lập trên ca `Tình cảm` có 0 quy tắc *Tân Biên*.

#### Gói 2 — `PR A2`: Tokenized Verifier v2, Gemini 2.5 Flash, Upstash Cache, Lazy Loaders & Telemetry

23. **`api/_lib/data.ts`** (**Modify**)
    *   **Type / Scope:** Server Data Lazy Loaders.
    *   **Proposed Changes:** Tách `ensureServerDataReady()` thành 6 hàm nạp lười theo tệp (`ensureGeoTimeReady`, `ensureKernelReady`, `ensureSolverReady`, `ensureKbRulesReady`, `ensureRectificationReady`, `ensureZhouyiReady`), giữ `ensureServerDataReady()` làm hàm bọc tương thích ngược để các tuyến nhẹ không phải đọc `kb/vanmenh_rules.json` (2,51 MB).
24. **`api/_lib/upstashRest.ts`** (**Create**) & **`api/_lib/rateLimit.ts`** (**Modify**)
    *   **Type / Scope:** Shared Upstash REST Client (Zero new npm deps).
    *   **Proposed Changes:** Tách lõi gọi `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (timeout `1.500 ms`, có cơ chế rơi về bộ nhớ cục bộ) từ `rateLimit.ts` sang `upstashRest.ts` để dùng chung cho rate limiting, cache bài đọc AI (TTL 30 ngày) và bộ đếm ngân sách hằng ngày (`DAILY_LLM_CALL_LIMIT = 500`).
25. **`api/_lib/telemetry.ts`** (**Create**)
    *   **Type / Scope:** Zero-PII Structured Observability.
    *   **Proposed Changes:** Sinh và gắn header `X-Request-Id` trên mọi phản hồi API; phát đúng 1 dòng log JSON không PII gồm `requestId`, `route`, `topic`, `packetHash`, `tierAttempted`, `tierSucceeded`, `cacheStatus`, `verifierOk`, `violationCodes`, `wasmColdStart`, `durationMs`, `payloadBytes`, `rateLimitBackend`.
26. **`api/_lib/enhanceToken.ts`** (**Create**)
    *   **Type / Scope:** Zero-PII HMAC Token Signer & Verifier.
    *   **Proposed Changes:** Ký và xác thực `enhanceToken` bằng `HMAC-SHA256` (`ENHANCE_TOKEN_SECRET`, TTL 15 phút), chỉ chứa `chartSha256`, bản đồ `topic -> packetHash`, và `exp` (cấm tuyệt đối PII).
27. **`api/_lib/readingEntityCatalog.ts`** (**Create**)
    *   **Type / Scope:** Closed Tokenized Handle Builder.
    *   **Proposed Changes:** Dựng bảng tra handle khép kín (`[[S*]]`, `[[B_S*]]`, `[[P*]]`, `[[R*]]`, `[[BZ*]]`) và từ điển thực thể đầy đủ (14 chính tinh, ~30 phụ tinh/sát–cát tinh, 4 Tứ Hóa, Tuần–Triệt, 12 cung, 12 địa chi) từ `ReadingEvidencePacket`.
28. **`api/_lib/readingVerifierV2.ts`** (**Create**) & **`api/_lib/readingAgent.ts`** (**Modify**)
    *   **Type / Scope:** Tokenized Verifier v2 & Deterministic Hydrator.
    *   **Proposed Changes:** Triển khai `verifyAndHydrateReadingDraftV2` (4 bước: lược đồ + handle khép kín, quét thực thể trần phủ đủ phụ tinh/Tứ Hóa/Tuần–Triệt, đối chiếu cực tính + ranh giới sao mượn `[[B_S*]]`, lưới an toàn y khoa/nguồn thiếu/định mệnh + điền nhãn tất định). Cập nhật `readingAgent.ts` kết nối tầng cache → mạch ngắt ngân sách → `GeminiReadingClient` → `verifyAndHydrateReadingDraftV2` → fallback bản tất định `PR A1`.
29. **`api/_lib/geminiReadingClient.ts`** (**Create**)
    *   **Type / Scope:** Live Gemini 2.5 Flash Client Adapter.
    *   **Proposed Changes:** Gọi Gemini 2.5 Flash (`thinkingBudget: 0`, `responseMimeType: 'application/json'`, `responseSchema` của `ReadingDraftV2`, timeout `8.000 ms`), khóa cứng chỉ chạy khi `ENABLE_LIVE_READING_LLM === 'true' && !process.env.VITEST && process.env.NODE_ENV !== 'test'`.
30. **`api/_lib/readingCache.ts`** (**Create**)
    *   **Type / Scope:** Versioned Zero-PII Cache & Daily Budget Circuit Breaker.
    *   **Proposed Changes:** Quản lý khóa `vm:read:v2:${RULE_VER}:${PROMPT_VER}:${topic}:${packetHash}` (TTL 30 ngày) và khóa mạch ngắt `vm:llm:daily:${YYYY-MM-DD}` (mặc định 500 lượt cache-miss/ngày) qua `upstashRest.ts`; fail-closed sang `fallbackReason: 'quota_exceeded'` khi hết hạn mức.
31. **`api/_lib/deepRead.ts`** (**Delete**) & **`api/_lib/readingSourceRetriever.ts`** (**Modify**)
    *   **Type / Scope:** Dead-Code Removal.
    *   **Proposed Changes:** Xóa `api/_lib/deepRead.ts` (không có UI gọi, không có verifier) và gỡ stub `createRagflowSourceRetriever` không sử dụng khỏi `readingSourceRetriever.ts`.
32. **`api/chart/bundle.ts`** & **`api/expert/[action].ts`** (**Modify**)
    *   **Type / Scope:** Existing Dynamic Serverless Endpoints (0 function mới).
    *   **Proposed Changes:** `api/chart/bundle.ts` gắn `X-Request-Id`, phát log telemetry và cấp `enhanceToken` + cờ `aiEnhancementAvailable` khi `ENABLE_LIVE_READING_LLM === 'true'`. `api/expert/[action].ts` gỡ nhánh `deep-read`, chuyển nhánh `reading-agent` sang xử lý yêu cầu nâng cấp AI theo chương có xác thực `enhanceToken` + `packetHash` + nạp lười dữ liệu (không đọc `kb/vanmenh_rules.json`).
33. **`apps/web/src/components/plain-reading/PlainReadingView.tsx`**, **`apps/web/src/lib/apiClient.ts`**, **`apps/web/src/types/viewModels.ts`** (**Modify**)
    *   **Type / Scope:** Non-Jumping Opt-in AI Chapter Upgrade UI.
    *   **Proposed Changes:** Hiển thị nút tùy chọn *"Diễn giải sâu bằng AI"* tại các chương đủ điều kiện khi `aiEnhancementAvailable === true`; gửi `POST /api/expert/reading-agent` với `enhanceToken`; hiển thị khung diễn giải bổ sung ngay dưới nút khi hoàn tất mà không ghi đè hay làm nhảy vị trí cuộn của bản đọc tất định; giữ nguyên bản đọc gốc khi có lỗi hoặc vượt hạn mức.
34. **Test Suites `PR A2` (`tests/server/reading-verifier-v2.test.ts`, `tests/server/reading-cache-and-budget.test.ts`, `tests/server/enhance-token-security.test.ts`, `scripts/eval-gemini-reading-v2.mjs`, cập nhật `tests/server/deep_read_and_synthesis.test.ts` & `api-handlers.test.ts`)** (**Create / Modify**)
    *   **Type / Scope:** Unit, Adversarial & Canary Evaluation Tests.
    *   **Proposed Changes:** Kiểm thử đối kháng bịa phụ tinh (`Lộc Tồn`, `Kình Dương`, `Địa Không`), Tứ Hóa, Tuần–Triệt, nâng cấp sao mượn `[[B_S*]]` thành sao cư, nhắc `III.3.2.16–18` / chẩn đoán y khoa; kiểm Zero-PII trên token/cache/log; kiểm hết ngân sách ngày rơi về tất định; cung cấp script đánh giá thực nghiệm 20 lá số chuẩn (`>= 90%` pass rate, `0` ca bịa sao) trước khi bật cờ production.

### Verification Plan

Mỗi gói PR phải chạy đủ cổng kiểm chứng độc lập (do worker QA mù không viết code thực thi) trước khi mở PR và trước khi merge:

*   **Data Integrity & Static Checks:**
    *   `pnpm run validate:data` (khớp toàn bộ schema KB & ngân hàng khảo giờ).
    *   `pnpm run typecheck` (TypeScript nghiêm ngặt cả `tsconfig.api.json` lẫn toàn bộ workspace).
    *   Kiểm tĩnh kiến trúc: `0` vòng lặp import trong `shared/engine/`, `0` import từ `shared/engine/` trong `apps/web/src/`, đếm tệp route trong `api/` `<= 12`.
    *   Chạy **CodeRabbit CLI** trên toàn bộ diff của PR và đóng sạch mọi lỗi mức Critical/Major.
*   **Compilation, Bundle Size & Security Gate:**
    *   `pnpm run build` — xác minh entry JS `< 280.000 B`, `0` tệp `.map` trong `apps/web/dist/`.
    *   `tests/server/bundle-security.test.ts` — xác minh `0` chuỗi cấm (`sovana-kernel`, `sovana-solver`, `sovana-geo-time`, `@vanmenh/kb`, `VM-CT-`, `VM-PT-`) trong toàn bộ `apps/web/dist/`.
    *   Kiểm kích thước tải mạng mặc định `POST /api/chart/bundle <= 250 KB`.
*   **Unit, Differential & Integration Tests:**
    *   `pnpm run test` (toàn bộ `@vanmenh/web`, `test:diff`, `test:server` đạt 100%, `0 fail`).
    *   `pnpm run test:guardrails` và `pnpm run project:test`.
    *   Bắt buộc có đủ 5 nhóm ca chứng minh chất lượng luận giải: (1) ca dương, (2) ca chỉ thay đúng 1 điều kiện (chứng minh câu nào đổi, câu nào giữ), (3) ca thiếu giờ (`DateReading` không suy 12 cung), (4) ca hai hệ Tử Vi–Bát Tự khác hướng hoặc thiếu căn cứ (`Tình cảm` 0 quy tắc *Tân Biên* vẫn có Bát Tự), (5) ca AI lỗi/timeout/vượt ngân sách/rớt verifier rơi về tất định.
*   **E2E, Accessibility & Real-Device Release Gate (`PR A1` → Live v1):**
    *   `pnpm run test:e2e` và `pnpm run test:qa-sweep` (Playwright + Axe 4 màn hình `1440x900`, `1280x800`, `390x844`, `360x800`: `0` lỗi Critical/Serious A11y, `0` tràn ngang, `0` lỗi console).
    *   Đẩy `PR A1` lên **Vercel Preview** và kiểm trực tiếp trên điện thoại thật qua cả 5 CUJ (`CUJ 1–5`) trước khi merge lên production làm bản Live v1.
*   **Empirical AI Canary Gate (`PR A2` trước khi bật `ENABLE_LIVE_READING_LLM=true`):**
    *   Chạy `scripts/eval-gemini-reading-v2.mjs` trên 20 lá số chuẩn + bộ mẫu đối kháng: bắt buộc đạt **tỉ lệ vượt verifier lần đầu `>= 90%`** và **`0` ca bịa sao (chính tinh, phụ tinh, Tứ Hóa, Tuần–Triệt) hoặc nhầm cung**; kiểm tra log JSON `X-Request-Id` không chứa PII và xác nhận rollback tức thì khi đặt `ENABLE_LIVE_READING_LLM=false`.
*   **Project Tracker Sync:**
    *   Cập nhật `docs/project/HANDOFF.md`, `TASKS.csv`, `CHECKS.csv` rồi chạy `pnpm run project:snapshot` và `pnpm run project:check`.

--------------------------------------------------------------------------------

*Drafted with EGM*
