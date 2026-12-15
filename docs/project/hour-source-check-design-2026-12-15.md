# Thiết kế kiểm tra giờ sinh · lát cắt offline

Audit độc lập `D:/Temp/vanmenh-hour-discovery-audit-2026-12-15.md` là đầu mối rà; kiểm lại nhánh `44e96f0`: `/vi/east` đã mặc định đọc theo ngày nếu thiếu giờ (`PlainReadingView`/`needsDateOnlyReading`), không đúng nếu mô tả rằng người dùng bắt buộc làm quiz trước. Tuy vậy đường `khao-gio` vẫn khởi tạo câu hỏi, có life-event và nút nâng `hospitalVerifiedHour`; `HopBanModal.profileToForm` coi `estimated` là confirmed; Agent Oracle mặc định giờ 12 và trạng thái bệnh viện. MCP `cast_ziwei_bazi_chart` chuyển args tới Oracle. Đây là các đường khác nhau, không suy một đường từ đường kia.

Luồng thay thế: từ bài đọc mở Kiểm tra giờ sinh; người dùng chọn giờ trên hồ sơ, khoảng người nhà nhớ hoặc chưa biết. Không hỏi đời tư, tải ảnh, chấm điểm, xếp hạng hay tự khóa. Giờ có trong hồ sơ là lời khai của người nhập, không phải ứng dụng xác minh giấy tờ; chỉ khi chủ động nhập giờ và phút mới dùng giờ đó. Khoảng chưa có biểu diễn đầy đủ đầu/cuối và qua ngày trong contract: tiếp tục đọc theo ngày, không đổi thành một khung hoặc giờ đại diện. Giữ nhãn ước tính/hồ sơ cũ và không tự xác nhận trong Hợp bàn. Đường khảo cũ được điều hướng về màn nguồn ngay cả khi vào bằng URL cũ; API cũ không bị xóa.

Agent Oracle/MCP: giữ hình dạng request cũ. Giờ do agent gửi không được gắn `hospitalVerifiedHour` hoặc `HOSPITAL_VERIFIED`. Ngày không giờ chỉ được trả phần bất biến hoặc chặn rõ nếu cấu trúc kết quả không thể biểu diễn an toàn; không phát lá số trưa như dữ kiện. Không khẳng định hai phương án 23–01 cùng ngày: chính sách Tý muộn và giờ Mặt Trời cần kiểm riêng. Không đưa so sánh C vào UI nếu chưa chứng minh engine, chuyển ngày/múi giờ và đủ mọi khung; không yêu cầu ảnh hoặc mốc đời.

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

### Chưa xong (tách riêng, không tự làm lớn)

- So sánh khoảng thật (đầu/cuối/qua ngày) chưa có contract và engine; UI chỉ đọc ngày.
- Chưa có `hourProvenance` `DOCUMENTED/REPORTED_*`; trần câu đối chiếu phía server chưa làm; API khảo cũ vẫn tồn tại.
- URL cũ còn nhận `lock=`; parser chưa chặn khóa khung 23–01.
- `PrintFullDossier` vẫn in "3 Trụ bất biến" — chưa sửa trong lát cắt này.
- Life events còn trong API/component cũ (không còn đường UI từ East).
- Fixture "Sovana 14/14 F1/F2, C1/C2" không có trong worktree này; không dùng làm payload UI.
- Chưa chạy build/bundle budget, E2E/Axe live; không mở localhost theo yêu cầu.
- Chưa có bằng chứng độ chính xác giờ sinh; không dùng số "100%" của benchmark.

