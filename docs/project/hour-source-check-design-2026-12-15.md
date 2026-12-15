# Thiết kế kiểm tra giờ sinh · lát cắt offline

Audit độc lập `D:/Temp/vanmenh-hour-discovery-audit-2026-12-15.md` là đầu mối rà; kiểm lại nhánh `44e96f0`: `/vi/east` đã mặc định đọc theo ngày nếu thiếu giờ (`PlainReadingView`/`needsDateOnlyReading`), không đúng nếu mô tả rằng người dùng bắt buộc làm quiz trước. Tuy vậy đường `khao-gio` vẫn khởi tạo câu hỏi, có life-event và nút nâng `hospitalVerifiedHour`; `HopBanModal.profileToForm` coi `estimated` là confirmed; Agent Oracle mặc định giờ 12 và trạng thái bệnh viện. MCP `cast_ziwei_bazi_chart` chuyển args tới Oracle. Đây là các đường khác nhau, không suy một đường từ đường kia.

Luồng thay thế: từ bài đọc mở Kiểm tra giờ sinh; người dùng chọn giờ trên hồ sơ, khoảng người nhà nhớ hoặc chưa biết. Không hỏi đời tư, tải ảnh, chấm điểm, xếp hạng hay tự khóa. Giờ có trong hồ sơ là lời khai của người nhập, không phải ứng dụng xác minh giấy tờ; chỉ khi chủ động nhập giờ và phút mới dùng giờ đó. Khoảng chưa có biểu diễn đầy đủ đầu/cuối và qua ngày trong contract: tiếp tục đọc theo ngày, không đổi thành một khung hoặc giờ đại diện. Giữ nhãn ước tính/hồ sơ cũ và không tự xác nhận trong Hợp bàn. Đường khảo cũ được điều hướng về màn nguồn ngay cả khi vào bằng URL cũ; API cũ không bị xóa.

Agent Oracle/MCP: giữ hình dạng request cũ. Giờ do agent gửi không được gắn `hospitalVerifiedHour` hoặc `HOSPITAL_VERIFIED`. Ngày không giờ chỉ trả phần tính theo ngày có cảnh báo placeholder hoặc chặn rõ nếu cấu trúc kết quả không thể biểu diễn an toàn; không phát lá số trưa như dữ kiện. Không khẳng định hai phương án 23–01 cùng ngày: chính sách Tý muộn và giờ Mặt Trời cần kiểm riêng. Không đưa so sánh C vào UI nếu chưa chứng minh engine, chuyển ngày/múi giờ và đủ mọi khung; không yêu cầu ảnh hoặc mốc đời.

Nguồn nội bộ: `api/_lib/readingHour.ts`, `invariantSanitizer.ts`, `agentOracle.ts`, `mcpRemote.ts`; `apps/web/src/lib/urlState.ts`, `textDossier.ts`, `east/useEastRectification.ts`, `components/HopBanModal.tsx`. Bằng chứng từ code không phải nghiên cứu độ chính xác giờ sinh. Mọi test dùng fixture tổng hợp offline.

## Kết quả lát cắt (2026-12-15, offline trên `44e96f0`, commit `d402219`)

Đã chốt, không mở server/browser/preview và không push:

- `HourSourceCheck` thay màn khảo: ba lựa chọn (giờ trong hồ sơ, người nhà nhớ khoảng, chưa biết). Bỏ hai ô khoảng giờ vì contract chưa biểu diễn đầu/cuối/qua ngày nên không thể so sánh; chọn khoảng chỉ giải thích rồi đưa về đọc ngày. "Chưa biết giờ" ghi date-only và đọc ngay. Không có `%`, xếp hạng hay khóa khung.
- Giờ khai không còn mang dấu xác minh: `hospitalVerifiedHour` luôn `false` ở form studio, `normalizeBirthProfile`, URL (`hosp=1` bị bỏ), Hợp bàn và `handleConfirmHospitalHour`. Giờ `entered` + khóa khung không còn in "từ hồ sơ cũ".
- Hợp bàn: `confirmed` chỉ khi ngày hợp lệ, đủ giờ/phút, không khóa khung và `hourOrigin === 'entered'`; sửa ngày/giờ không tự nâng ước lượng.
- Agent/MCP: giờ do agent gửi → `EXACT_TIME`, `hospitalVerifiedHour:false`, `rectStatus:null`; thiếu giờ → `UNKNOWN`, `INVARIANT_INTERSECTION`, `subject.hourSource='unknown'`, `shichen:null`, `solarDate` chỉ ngày, `ziwei.palaces:[]`. Synastry thiếu giờ bị từ chối. `createdAt` phải có giờ và offset, nếu không bị từ chối thay vì đoán.
- Đường cũ: URL `step=2`/`khao-gio` mở màn nguồn; hook khảo không còn `active` nên không gọi `/api/rectification/*`.

### Kiểm chứng offline

- Web (6 tệp, 29 test): `hour-source-check` 4, `hour-provenance` 5, `hopban-hour-source` 3, `birth-integrity` 10, `v2-m6-invariant-print` 5, `v5-studio-shell` 2. Tất cả đạt.
- Server direct handler, stub toàn bộ `fetch`: `hour-oracle-contract` 8, `hour-oracle-real` 3 (engine WASM thật), `hour-mcp-contract` 1 → 12/12 đạt.
- `pnpm run typecheck` đạt.

### Giới hạn đo bằng kernel offline

Probe tạm (đã xoá) gọi `computeServerChartBundle` với `lateZiPolicy: 'next-day'`:

- `1985-02-04` (ngày Lập Xuân): 00:30 cho Năm Giáp Tý / Tháng Đinh Sửu; 12:00 cho Năm Ất Sửu / Tháng Mậu Dần. Năm và Tháng đổi trong cùng ngày.
- `1990-06-15`, `1985-02-04`, `2008-09-12`: Trụ Ngày đổi ở 23:30 (Tân Hợi → Nhâm Tý; Giáp Tuất → Ất Hợi; Ất Mão → Bính Thân).

Vì vậy không được gọi Năm–Tháng–Ngày là "ba trụ bất biến" chỉ vì placeholder 12:00. Nhãn UI đổi thành "3 trụ theo ngày · chưa khóa giờ" kèm cảnh báo tiết khí/23–01; payload agent thêm `bazi.basis` (`NOON_PLACEHOLDER`) và `caveatVi`. Cùng một canh chưa chắc cùng trụ: canh Tý vắt 23:00–00:59 có thể khác Trụ Ngày, nên màn mới không mở khóa khung.

## Lô chốt 2 (sau `3b6d2d3`, commit `96400cd`)

Hai đường hiểu nhầm còn lại đã xử lý, vẫn offline và không đổi contract mạng:

- **Bản in:** `PrintFullDossier` đổi tiêu đề thành `HỒ SƠ THEO NGÀY (CHƯA KHÓA GIỜ SINH)`, mục `3 trụ theo ngày`, bỏ câu "0% suy đoán bừa" và "bất biến" (kể cả fallback "Đang ở chế độ Bất Biến"); thêm cảnh báo tính tại 12:00, có thể đổi gần tiết khí hoặc khi sinh 23:00–23:59. Test DOM offline trong `v2-m6-invariant-print` kiểm cả nhãn mới lẫn việc không còn `3 TRỤ BẤT BIẾN`/`0% suy đoán`; bốn tệp render bản in đạt 24/24 sau tu chỉnh.
- **`lock=` cũ:** parser chỉ giữ khóa khung khi link không có đồng hồ và `hs=entered|manual`. Khóa trần (không `hs`) hoặc `hs=estimated` bị hạ về đọc ngày; đồng hồ ghi rõ luôn thắng khóa khung và không bị xóa. `normalizeBirthProfile` cũng bỏ khóa không có bằng chứng người chọn. Không tự gắn `hospitalVerifiedHour`.
- **Test mới:** `legacy-lock-link` 5 ca (khóa trần → date-only; `h=23&min=30&hs=entered&lock=0` giữ 23:30 và bỏ khóa; link có giờ nhưng không provenance vẫn giữ giờ, không gọi `fetch`; estimated bị bỏ, manual được giữ; round-trip nhánh manual). `hopban-hour-source` thêm ca 23:30 cho cả hai người, xác nhận nút gọi `fetchHopBan` đúng một lần và không có `fetch` mạng. `qa-phase2-regression` và `ui-and-poster` cập nhật theo luật mới (khóa trần bị bỏ; ca nhánh dùng `hs=manual`).
- **Regression kernel tiết khí:** `tests/server/hour-jieqi-boundary.test.ts` giữ 3 ca ổn định: `1990-06-15` 00:30 = 12:00; 23:30 đổi Trụ Ngày; `1985-02-04` (Lập Xuân) đổi Năm và Tháng. Không còn là probe tạm.

### Kiểm chứng lô 2

- Kiểm độc lập sau mốc `52c9759` (Dot đã chạy; phiên này không chạy lại): server 15/15, web 14/14, offline.
- Trong phiên, trước tu chỉnh fallback: web 8 tệp, 53 test đạt: `legacy-lock-link` 5, `hopban-hour-source` 4, `hour-provenance` 5, `hour-source-check` 4, `birth-integrity` 10, `v2-m6-invariant-print` 5, cùng `qa-phase2-regression` và `ui-and-poster`.
- Server: `hour-jieqi-boundary` 3 + `hour-oracle-real` 3 đạt; bộ hợp đồng giờ trước đó 12/12 vẫn giữ.
- `pnpm run typecheck` đạt; `pnpm run build` đạt, entry chính 240.74 kB (< 280,000 B); `assertBuiltBundleSecurity()` đạt.
- `pnpm run test:guardrails` đã chạy nhưng **không tính vào danh sách offline**: script không dựng harness/listener; mặc định gọi endpoint công khai `https://vanmenh-ai.toanhinh1977.workers.dev` và `https://vanmenh-tuvi.vercel.app/api/mcp`; chưa xác minh biến override kế thừa từ shell.

### Chưa xong (tách riêng, không tự làm lớn)

- So sánh khoảng thật (đầu/cuối/qua ngày) chưa có contract và engine; UI chỉ đọc ngày.
- Chưa có `hourProvenance` `DOCUMENTED/REPORTED_*`; trần câu đối chiếu phía server chưa làm; API khảo cũ vẫn tồn tại.
- Khóa khung Tý 23–01 vẫn có thể được chọn thủ công; hiện chỉ ghi nhãn "tự chọn", chưa có kiểm riêng cho Tý muộn/giờ Mặt Trời thật.
- `apps/web/tests/e2e/hour-integrity.e2e.mjs` còn kịch bản quiz cũ ("Thử tìm giờ sinh", so sánh hai khung) nên đã lệch UI; chưa viết lại và chưa chạy browser.
- Life events còn trong API/component cũ (không còn đường UI từ East).
- Fixture "Sovana 14/14 F1/F2, C1/C2" không có trong worktree này; không dùng làm payload UI.
- Chưa chạy E2E/Axe live; không mở localhost/preview theo yêu cầu.
- Chưa có bằng chứng độ chính xác giờ sinh; không dùng số "100%" của benchmark.


## Đối chứng cùng canh tại ranh tiết khí

Sau mốc `e0cad64`, kiểm trực tiếp gói `sovana-geo-time` đang cài của Vận Mệnh và đường `executeAgentOracleAction`, không dựng server. Với fixture tổng hợp Hà Nội ngày 07/08/2024, giờ đồng hồ 07:05 và 07:30 nằm trong cùng canh, hai đường đều cho cùng trụ Giờ, cùng trụ Năm và Ngày, nhưng trụ Tháng đổi từ Tân Mùi sang Nhâm Thân. Đây chỉ là nhận xét cho **hai thời điểm cụ thể**, không chứng minh ổn định trên toàn canh hoặc khẳng định thời khắc tiết khí chính xác. Ngày đối chứng 08/08/2024 lúc 07:00 và 07:59: bốn trụ của Oracle trùng nhau trong hai mẫu ấy.

Lượt thử ban đầu 07:00 so với 07:59 ngày 07/08 trả cùng trụ tháng ở Oracle, nên giả thuyết hai đầu sẽ cắt ranh thất bại; không dùng kết quả đó để phủ nhận chuyển tiết. Test thay bằng 07:05–07:30 sau khi kiểm trực tiếp, ghi đủ hai đường và điều kiện. Chưa chứng minh mọi thời điểm trong ngày, khoảng sinh hay cả một canh có cùng lá số. UNKNOWN/TIME_WINDOW vẫn dùng 12:00 nội bộ: tính bất biến theo placeholder không chứng minh tính bất biến theo giờ sinh thực, vì vậy chưa đủ căn cứ để chấm hay so sánh tự động hai giả thuyết. Test kernel/Oracle chỉ kiểm tính toán, không xác thực giờ sinh thực.

Kiểm lại trên nhánh sau `e0cad64`: server/contract/kernel **18/18**, ba tệp UI giờ sinh **13/13**, typecheck API và web đều đạt. Các lệnh gọi handler trực tiếp offline, không mở listener. Hai trường hợp thử sai giả thuyết 07:00–07:59 được sửa thành cặp 07:05–07:30 sau khi đọc kết quả; không tính lượt thất bại là đạt.
