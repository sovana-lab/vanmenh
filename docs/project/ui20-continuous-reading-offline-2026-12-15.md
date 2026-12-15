# UI-20 · Luận liên tục mặc định, kiểm thử offline

Theo chỉ đạo chủ repo, không mở server, dashboard live hoặc trình duyệt. Nhánh này giữ nguyên các đối chiếu nguồn UI-20 và không thay engine/API.

## Bản đồ sáu phần hiện có

`api/_lib/expertSynthesis.ts` đã tạo sáu chương: (1) bản thân: Mệnh, Thân, Phúc Đức; (2) nghề: Quan Lộc, Mệnh, Thiên Di; (3) tài sản: Tài Bạch, Điền Trạch, Phúc Đức; (4) tình cảm: Phu Thê, Tử Tức, Quan Lộc; (5) sức khỏe: Tật Ách và Nhật Chủ Bát Tự; (6) đại hạn, lưu niên, lưu nguyệt. Đây là **map engine**, không chứng minh toàn bộ câu trong sáu chương đã được rà nguồn hay sẵn sàng đưa ra mặc định. Đặc biệt chưa có căn cứ để ghép Nhật Chủ vào phần sức khỏe hay đưa các suy luận Bát Tự cùng câu hỏi thành đối chiếu độc lập.

Bài đọc mặc định giờ dựng đủ sáu chương liên tục theo thứ tự Bản thân, Nghề, Tài–Điền, Tình cảm, Sức khỏe/Tật Ách, Theo năm. Mỗi chương chỉ hiện nội dung có quy tắc nguồn đã rà; khi không đủ căn cứ thì hiện câu bỏ luận rõ ràng thay vì suy diễn. Theo năm luôn có tiêu đề thứ sáu: nêu phạm vi đại hạn–tiểu hạn khi đủ dữ liệu, nêu vị trí lưu niên–tiểu hạn khi chỉ có vị trí, và bỏ luận khi thiếu dữ liệu năm. Khi thiếu giờ hoặc dữ liệu invariant, giữ bài đọc theo ngày; không dựng đủ sáu phần. Nút mở bản sáu chương được bỏ khỏi bàn và inspector. Các đoạn có ích và nguồn của bốn phần vẫn được giữ; không tự động đưa nguyên sáu chương engine vào bài vì nhiều câu chưa được xác minh.

Bỏ khối danh sách nên làm/tránh ở phần cẩm nang, bản in, tổng quan năm, lưu nguyệt và briefing; bỏ nút tạo thẻ Story khỏi briefing. Nội dung dữ liệu và API không bị xóa. Nút Hợp bàn nằm trong menu công cụ phụ; luồng App → menu → trang công cụ → hộp thoại đối chiếu hai lá số được thử DOM với dữ liệu tổng hợp. Sửa định tuyến để trang Hợp bàn không bị ép sang bảng Bát Tự. Thời gian chưa rõ vẫn được kiểm trong test Hợp bàn hiện có.

## Độ phủ thực tế của sáu chương hiện tại

| Chương | Điều kiện hiển thị nội dung đã rà | Khoảng trống còn lại |
| --- | --- | --- |
| Bản thân | Nam Phái, có giờ, không che invariant: `menhThanReading` cho Mệnh đơn thủ Thiên Đồng/Thiên Cơ có độ sáng hợp lệ, không Tuần/Triệt/Kình/Hóa Kỵ, kèm vị trí Thân; hoặc `selfSourceReading` cho Phúc Đức có cặp Tử Vi–Thiên Phủ/Thất Sát/Phá Quân cư trực tiếp, không Tuần/Triệt/Kình/Hóa Kỵ. | Chỉ phủ hai chính tinh tại Mệnh và một nhóm cặp tại Phúc Đức; chưa có diễn giải đã rà cho phần lớn Mệnh–Thân–Phúc Đức và mọi tổ hợp khác. |
| Nghề | Thẻ nghề đã rà (có `sourceNoteVi` và đoạn diễn giải), hoặc ghi chú Quan Lộc trong `careerRelationshipSourceReadings` (Thiên Lương 8.12, Thiên Mã 8.22). Khi có giờ và đã có nội dung nghề, hiện thêm quan sát Bát Tự tháng/ngày ở mức dữ kiện, không kết luận nghề. | Chưa phủ các nhánh II.8 và tổ hợp Quan Lộc khác; Bát Tự vẫn là quan sát có giới hạn, chưa phải nhận định độc lập cùng câu hỏi hay kết luận đồng thuận/bất đồng. |
| Tài–Điền | Hai quy tắc cư trực tiếp: Lộc Tồn tại Điền Trạch (II.7.22) và Thiên Mã tại Tài Bạch (II.12.24), không Tuần/Triệt/Kình/Hóa Kỵ. Quy tắc độc lập II.7.33 chỉ hiện khi Tuần và Triệt cùng án Điền Trạch; diễn ý về phần tự gây dựng chỗ ở, không dự đoán sở hữu nhà đất. | Chưa có diễn giải rộng cho Tài Bạch/Điền Trạch, chưa có thẻ đã rà cho Tiền bạc và chưa nối Bát Tự. |
| Tình cảm | Thẻ tình cảm đã rà, hoặc ghi chú Phu Thê (Thiên Đồng 14.3, Thái Tuế 14.25, Thiên Mã 14.24). Khi có giờ và đã có nội dung tình cảm, hiện thêm dữ kiện chi ngày/trụ tháng và tương tác chi ngày đã ánh xạ ở mức dữ kiện. | Chưa phủ toàn bộ Phu Thê; Bát Tự chưa đủ tiền đề để kết luận quan hệ hay xác nhận đồng thuận/bất đồng. |
| Sức khỏe/Tật Ách | Luôn hiện lưu ý văn hóa tham chiếu và vị trí chi Tật Ách nếu có; luôn bỏ luận phần luận giải sức khỏe. | Chưa có quy tắc nguồn đã rà cho Tật Ách và cố ý không suy diễn bệnh tật hay lời khuyên y tế. |
| Theo năm | `annualScopeReading` khi đủ Nam Phái, giờ, không che invariant, `targetYear` hợp lệ, có cung đại hạn và cung tiểu hạn; nếu không thì chỉ nêu vị trí lưu niên–tiểu hạn khi cả hai cung xác định; nếu thiếu dữ liệu năm thì giữ tiêu đề thứ sáu và hiện câu bỏ luận `chapter-abstention-theo-nam`. | Chưa có luận hạn sâu được thẩm định điều kiện, chưa có lưu nguyệt và chưa dự đoán diễn biến; trường hợp chỉ có vị trí chưa phải lời luận. |

Chưa đạt yêu cầu **sáu chương sâu mặc định**: phần bản thân chưa có đủ diễn giải đã rà Mệnh–Thân–Phúc Đức; bốn mục giữa chỉ có lát cắt được triển khai, chưa phủ mọi nhánh nguồn; phần năm chưa có luận hạn được thẩm định điều kiện. Chưa rà mọi biến thể, sao mượn và nguồn của sáu chương engine; chưa khẳng định bài đọc hoàn chỉnh. Không ép Bát Tự để đủ chương. Các đường dữ liệu, in ấn và liên kết cũ vẫn tồn tại; một số câu khuyên tự nhiên bên trong đoạn luận hiện hữu và công cụ phụ chưa được rà hết. UI-20 vẫn todo.

## Kiểm thử lát cắt bỏ luận Theo năm

Thêm ca đỏ trước khi sửa cho cả bundle WASM tổng hợp và mock: khi xóa `luuNienSummary`, DOM chỉ có năm tiêu đề chương và thiếu tiêu đề thứ sáu `Theo năm`. Sau khi thêm chương bỏ luận, cả hai ca xanh: đủ sáu tiêu đề, có `continuous-chapter-theo-nam`, `chapter-abstention-theo-nam`, không có `annual-scope-reading`. Đồng thời sửa lỗi thứ tự hook `useMemo` của bản nháp khi chuyển sang bài đọc theo ngày và cập nhật kỳ vọng `plain-reading-studio-v2` theo quy tắc chỉ hiện nội dung đã rà hoặc bỏ luận.

Nhóm kiểm thử offline liên quan đạt 17 tệp / 58 test, gồm continuous-six-chapters-wasm, continuous-reading, plain-reading-studio-v2, v5-split-studio, các tệp nguồn WASM/DOM (career, relationship, batch4, Thiên Mã, Tài–Điền, Phúc Đức, Mệnh–Thân, Theo năm, đọc theo ngày), career-source-comparison, bazi-comparison-boundary, plain-reading-thien-tuong-context và reading-evidence; typecheck web đạt. Chỉ dùng fixture tổng hợp offline; không chạy server/preview, browser, localhost, network, test:guardrails, push hay deploy.

## Điền Trạch · Tân Biên II.7.33

Điều kiện là cả hai dấu Tuần và Triệt trên cùng cung Điền Trạch, không phải một trong hai hoặc ở cung khác. Giữ nguyên hai nhánh nguồn II.7.22 và II.12.24 cùng các điều kiện chặn riêng. Kiểm thử bằng một lá số tổng hợp do WASM tính: hiện lời luận và mục nguồn trong chương Tài–Điền khi có đủ hai dấu; khi bỏ riêng mỗi dấu, không hiện mục này.

## Lô 2 · Làm sâu Nghề và Tình cảm (Thiên Tướng, Thất Sát, Hóa Kỵ và lô điều kiện II.8 / II.14)

- **Hiển thị rõ cấu trúc trên từng kết luận (`groundedNote.ts`, `PlainReadingView.tsx`):** mỗi mục trong `Nghề` và `Tình cảm` (kể cả thẻ `reviewedCard`) nay nêu tường minh cung, sao, địa chi, độ sáng (`Miếu`/`Vượng`/`Đắc`/`Bình`/`Hãm`), sao đồng cung hoặc tình trạng đơn thủ/Vô Chính Diệu kèm sao mượn từ cung đối chiếu (nếu có), mục `Điều kiện làm đổi lời luận:` và đúng mục nguồn Tân Biên (`phần II, mục ...`). Gợi ý thực tế nếu có đều gắn trực tiếp với chi tiết cung–sao của lá số, không dùng mục `nên làm/nên tránh`, không gán cát–hung cố định hay dự báo chắc chắn.
- **Lô điều kiện mới và nhánh từ điển đã nối lên bài đọc (`careerRelationshipSourceReadings.ts`):**
  - *Thiên Tướng (`II.8.11`, `II.14.11`, `II.8.1`, đối chiếu độ sáng `II.3.11`):* bổ sung đơn thủ Mão/Dậu (Hãm), đồng cung Liêm–Tướng (Tý/Ngọ), Vũ–Tướng (Dần/Thân) ở cả Quan Lộc và Phu Thê; nối cặp Tử–Tướng (`II.8.1`) và giữ thẻ Thiên Tướng Đắc (`II.8.11`/`14.11`) với ngữ cảnh đầy đủ.
  - *Thất Sát (`II.8.13`, `II.14.13`, `II.8.1`, đối chiếu độ sáng `II.3.13`):* nối nhánh đơn thủ Miếu (Dần/Thân, Tý/Ngọ) lên bài đọc; bổ sung đơn thủ Thìn/Tuất (Hãm), đồng cung Vũ–Sát (Mão/Dậu) ở cả hai cung và Tử–Sát (Tỵ/Hợi) ở Quan Lộc/Phu Thê.
  - *Hóa Kỵ (`II.8.19`, `II.14.22`, đối chiếu `II.3.26`):* nối nhánh `14.22` (Phu Thê) và ngoại lệ `8.19` Nhật–Nguyệt–Kỵ Sửu/Mùi lên bài đọc (có chặn Tuần/Triệt); bổ sung nhánh `8.19` Hóa Kỵ cư trực tiếp Quan Lộc (ngoài hai ngoại lệ Nhật–Nguyệt Sửu/Mùi và Liêm–Tham Tỵ/Hợi), nêu rõ chi Đắc địa theo `II.3.26` và điều kiện ngoại lệ làm đổi lời luận.
  - *Lô đã rà II.8/14 khác:* nối lên bài đọc các nhánh `8.3`, `8.15`, `8.18`, `8.39`, `14.8`, `14.16`, `14.23`, `14.26`, `14.28` cùng các cặp chính tinh Quan Lộc từ `shared/pairReadings.ts`.
- **Phát hiện giới hạn an sao bằng WASM (ghi nhận trung thực, không đánh dấu đã kiểm WASM):**
  - `II.8.29` (Thất Sát Dần/Thân gặp Hóa Quyền đồng cung): quét 1.944 lá số WASM Nam Phái xác nhận 10 sao nhận Hóa Quyền đều là chính tinh khác Thất Sát, nên cung Thất Sát đơn thủ tại Dần/Thân không có Hóa Quyền đồng cung bản mệnh.
  - `II.14.30` (Cô Thần và Quả Tú cùng cư Phu Thê): phép an sao Nam Phái đặt Cô Thần và Quả Tú cách nhau 4 chi (tam hợp), không đồng cung trong một cung.
  - `III.3.2.16–18` vẫn giữ nguyên trạng thái `thieu_ban_nguon` (`blocked_source_missing`).
- **Bảng trạng thái 5 tầng theo lô điều kiện:** lưu riêng tại [tan-bien-condition-batches-2026-12-15.csv](tan-bien-condition-batches-2026-12-15.csv), tách rõ `đã định vị nguồn` / `đã rà điều kiện` / `đã đưa lên bài đọc` / `đã kiểm bằng WASM và giao diện` / `thiếu bản nguồn`.

## Lô 3 · Đối chiếu Bát Tự độc lập trên cùng câu hỏi Nghề và Tình cảm

- **Nguồn Bát Tự độc lập (`baziCrossCheck.ts`):** dùng trực tiếp **Tử Bình Chân Thuyên** (`Luận dụng thần`, `Luận dụng thần thành bại cứu ứng`, `Luận dụng thần biến hóa`, `Luận hình xung hội hợp giải pháp`, và `Luận thê tử` dòng 294–298); tuyệt đối không dùng Tân Biên làm nguồn Bát Tự, không gán nhãn tốt/xấu cố định. Tương tác chi (lục xung, tương hình Tý–Mão, tự hình, tam hình đủ bộ, lục hợp, bán tam hợp, lục hại, lục phá) được tính tất định trực tiếp từ bốn trụ để không bị đánh lừa khi thiếu interaction catalog.
- **Chỉ chốt `Cùng hướng` / `Khác hướng` / `Thiếu căn cứ` khi đủ tiền đề chứng minh:**
  - *Nghề (WASM + DOM):* `1991-01-12 22:00` → **Cùng hướng** (Thiên Tướng Đắc Quan Lộc Tỵ + Chính Quan cách Quan–Ấn tương sinh); `1992-05-05 00:00` → **Cùng hướng** (Thiên Tướng Hãm Dậu + Ấn khinh phùng Tài); `1990-01-25 04:00` → **Khác hướng** (Thiên Tướng Hãm Mão vs Chính Ấn cách Quan–Ấn song toàn); `1992-07-05 12:00` → **Khác hướng** (Thiên Tướng Đắc Tỵ vs Chính Tài cách bị tự hình chi tháng); phản ví dụ `1994-06-04 04:00` và `1990-07-05 16:00` (vừa xung/bán hình vừa hội hợp) → **Thiếu căn cứ**.
  - *Tình cảm (WASM + DOM):* `1990-03-15 00:00` → **Cùng hướng** (Hóa Kỵ Phu Thê Sửu + tọa hạ tương hình Tý–Mão không hợp giải); `1991-09-05 08:00` → **Khác hướng** (Tử Vi–Thiên Phủ Phu Thê Dần vs Dần–Thân lục xung chi ngày không hợp giải); `1990-07-15 08:00` → **Khác hướng** (Liêm–Tướng Phu Thê Tý vs Thiên Ấn cách + chi ngày Chính Quan không hình/xung/phá/hại và không Tài phá Ấn); `1990-07-05 04:00` → **Thiếu căn cứ**.
- **Kiểm tra độc lập hai hệ:** thay đổi cung Quan Lộc Tử Vi không làm thay đổi `baziDirection`/`baziSummaryVi` mà chỉ đổi kết luận đối chiếu (`cùng hướng` → `khác hướng`); xóa `bazi.interactions` vẫn phát hiện đúng lục xung bốn trụ; thiếu giờ sinh ẩn hoàn toàn khối đối chiếu. Giữ nguyên khối quan sát cũ `career-source-comparison` và `relationship-source-comparison` để bảo toàn ranh giới hồi quy.

## Lô 4–5 · QA độc lập giờ sinh (Track 1) và cứng hóa Nghề / Phu Thê (Slice A)

- **Lô 4 (`a638d15`, `T-UI20-B4`):** Thêm 15 ca QA độc lập offline (`tests/server/ui20-independent-hour-flow-qa.test.ts` 8/8, `apps/web/tests/ui20-independent-hour-flow-qa.test.tsx` 7/7) kiểm chứng 3 bất biến giờ sinh trên dữ liệu tổng hợp: (1) `UNKNOWN`/`TIME_WINDOW` đọc ngay 3 trụ theo ngày (kèm lưu ý 12:00/tiết khí/23:00, không dựng 12 cung); (2) bỏ qua 1–3 lượt, trùng ID, bỏ qua sau khi trả lời hoặc bỏ qua hết giữ nguyên bit-for-bit mọi trường điểm/xếp hạng và không tự nâng `LOCKED`; (3) câu phẳng, lặp đáp án không rõ, mâu thuẫn, so sánh 2 mốc sai biên hoặc URL `lock=` trần/`hs=estimated` không tự chốt hay chấm điểm giờ.
- **Lô 5 (`59df6fb`, `T-UI20-B5`, Slice A):**
  - Sửa lỗi khớp chuỗi `mục 14.1` đè `mục 14.11` (Thiên Tướng Đắc Phu Thê) trong `baziCrossCheck.ts` bằng regex ranh giới mục chuẩn; tách hiển thị khối đối chiếu Bát Tự khỏi `baziComparison`; bổ sung `practicalShiftVi` bám cụ thể cung/trụ nêu rõ tác động thực tế của 3 kết luận `cùng hướng`, `khác hướng`, `thiếu căn cứ` mà không dự báo chắc chắn hay lặp danh sách nên làm/tránh.
  - Bổ sung `describePalaceAbstention`/`describePalacesAbstention` (`groundedNote.ts`, `continuousReadingChapters.ts`) giữ nguyên tiền tố `Chưa có quy tắc nguồn đã rà...` và nêu rõ nguyên nhân thực tế của cung (`Tuần Trung`, `Triệt Lộ`, `Kình Dương`, `Hóa Kỵ`, `Vô Chính Diệu`/sao mượn, hoặc sao cư trực tiếp chưa thuộc tập đã rà); thêm chặn `Tuần`/`Triệt`/`Kình Dương`/`Hóa Kỵ` cho thẻ cặp Phu Thê (`relationshipAdvice.ts`).
  - QA phản chứng độc lập đổi 1 điều kiện (`apps/web/tests/ui20-independent-counterfactual-qa.test.tsx`, 11/11; 11 tệp liên quan 92/92) xác minh từng điều kiện đổi Nghề hoặc Phu Thê giữ nguyên cung còn lại, đổi chi Bát Tự giữ nguyên Tử Vi trong khi lật verdict và `practicalShiftVi`, và không rò Tân Biên vào Bát Tự. Build + `assertBuiltBundleSecurity()` đạt (`index-BZ65NZdf.js` = `225,616 B`).
- **Lô 6 (`d81eeb5`, `T-UI20-B6`, Ma trận 12 cung Tân Biên):** Lưu bảng đối chiếu toàn bộ 12 cung (`II.4`–`II.15`) + Theo năm (`III.1`–`III.3`) tại [tan-bien-12-palaces-matrix-2026-12-15.csv](tan-bien-12-palaces-matrix-2026-12-15.csv) (778 nhánh con / 642 mục duy nhất). Số mục trung thực tại mốc sau Slice A: **211 | 133** đã đối chiếu, **64 | 39** đã tích hợp UI, **48 | 32** đã kiểm thử WASM+DOM, **3 | 3** thiếu nguồn (`III.3.2.16–18`), **564** chưa đối chiếu (chỉ lập chỉ mục, không tính phủ). Giữ nguyên ghi nhận `II.8.29` và `II.14.30` không phát sinh đồng cung WASM, `II.7.31`/`II.14.32` chặn thiếu định lượng và `II.11` (55 nhánh) chặn toàn bộ để tránh suy diễn y tế.

## Lô 7–8 · Cứng hóa biên giờ sinh và làm sâu Bản thân / Tài–Điền (Slice B)

- **Lô 7 (`3979916`, `T-UI20-B7`):** Cứng hóa 5 lỗi biên giờ sinh/khảo giờ và vệ sinh dữ liệu tổng hợp: (1) `buildServerRectificationPayload` / `evaluateRectificationStep` cấm `status: 'LOCKED'` khi 0 câu trả lời thực chất (`askedCount === 0` hoặc chỉ `_NA`), kể cả khi có `lifeEvent` + `headToHeadChoice`; (2) `urlState.ts` loại `hs=estimated` + đồng hồ khỏi giờ đã chốt và bỏ `hs=` thừa khỏi URL đọc ngày; (3) `HourSourceCheck.tsx` xét `Tý muộn` chế độ `civil` theo đúng giờ dân dụng thay vì `trueSolarTime.isLateZi`; (4) `useEastRectification.ts` dừng cục bộ ở lượt bỏ qua thứ 3 (0 fetch thừa) và reset đếm bỏ qua khi Quay lại/đổi sự kiện; (5) `candidateBirthTimeComparison.ts` yêu cầu đủ 12 cung và từ chối placeholder trụ giờ; (6) thay fixture cá nhân bằng ngày tổng hợp ở 3 tệp test server. Kiểm thử: 12 tệp server 76/76, 23 tệp web (chung B7+B8) 189/189, typecheck/build/bundle đạt.
- **Lô 8 (`884d801`, `T-UI20-B8`, Slice B):**
  - *Bản thân (`selfFocusReadings.ts`):* thêm Mệnh `II.4.2.11` (Thiên Tướng), `II.4.2.13` (Thất Sát, kèm nhánh lật can năm `Ất/Tân` tại Mão/Dậu và chặn `Thiên Hình`), khung Thân `II.4.1.1`, Phúc Đức `II.6.1.11`, `II.6.1.13`, ngoại lệ dương `II.6.1.43` (Nhật–Nguyệt–Kỵ Sửu/Mùi) so với `II.6.1.25`, và 7 cặp `pairReadings` Phúc Đức có chặn đầy đủ; giữ nguyên hợp đồng `menhThanReading()` và `selfSourceReading()`.
  - *Tài–Điền (`wealthSourceReadings.ts`):* thêm Tài Bạch `II.12.29` (Đẩu Quân), `II.12.11/13/23`, Điền Trạch `II.7.10/7.2/7.4/7.13/7.25` (Hóa Kỵ Điền Trạch dương, có chặn Tuần/Triệt/Kình) và 18 cặp `pairReadings` Tài–Điền có `placementVi`/`flipConditionVi`; bảo toàn nguyên vẹn `II.7.22`, `II.12.24`, `II.7.33` (chỉ bật khi đủ cả Tuần và Triệt trên Điền Trạch) và giữ chặn `II.7.31`.
  - *QA độc lập:* `ui20-independent-counterfactual-qa.test.tsx` (18/18: 11 Slice A + 7 Slice B) + `self-wealth-focus-wasm.test.tsx`; build + `assertBuiltBundleSecurity()` đạt (`index-DAFUfQP8.js` = `226,051 B`, 0 `.map`).

## Lô 9 · Tật Ách chỉ dữ kiện văn hóa và Theo năm Phần III (Slice C)

- **Lô 9 (`0d35271`, `T-UI20-B9`, Slice C):**
  - *Tật Ách (`groundedNote.ts`, `continuousReadingChapters.ts`, `PlainReadingView.tsx`):* giữ tuyệt đối `supported: false` ở mọi cấu hình sao/chặn; bổ sung `describeHealthCulturalFacts` (`health-cultural-facts`) chỉ ghi địa chi và sao cư trực tiếp/sao mượn kèm ranh giới tham khảo văn hóa (0 cơ quan, 0 bệnh lý, 0 lời khuyên y tế, 0 trích dẫn `II.11.2.9/11/18`).
  - *Theo năm (`annualFocusReadings.ts`):* bảo toàn nguyên trạng `annualScopeReading()` (`annual-scope-reading`); bổ sung ghi chú Phần III (`III.3.1` nhịp Nam Đẩu, `III.3.2.11` Thiên Tướng sáng và Hãm sạch, `III.3.2.13` Thất Sát sáng sạch) với đầy đủ điều kiện chặn (`Tuần`/`Triệt`, Sát tinh, `Hóa Kỵ`, `Khôi+Hình`, `Đại/Tiểu Hao`, `Thiên Hình`, `Vô Chính Diệu`, toàn bộ Hãm Thất Sát) và tuyệt đối không dẫn hay nối `III.3.2.16–18`.
  - *QA độc lập & build:* 7/7 `health-annual-focus-wasm.test.tsx` + 22/22 `ui20-independent-counterfactual-qa.test.tsx` (13 tệp web 131/131 pass), `pnpm run typecheck` đạt, Vite build + `assertBuiltBundleSecurity()` đạt (`index-B9iFv6L2.js` = `226,051 B`, 0 `.map`).

## Lô 10 · Đồng bộ ma trận 12 cung cuối và tổng kiểm offline (`09600fd`, `T-UI20-B10`)

- **Số mục trung thực sau toàn bộ Slice A–C ([tan-bien-12-palaces-matrix-2026-12-15.csv](tan-bien-12-palaces-matrix-2026-12-15.csv), 778 nhánh con / 642 mục duy nhất):**
  - Đã đối chiếu (`doi_chieu=yes`): **211** nhánh | **133** mục duy nhất.
  - Đã tích hợp UI (`tich_hop=yes`): **129** nhánh | **69** mục duy nhất (tăng từ 64 | 39).
  - Đã kiểm thử WASM+DOM (`kiem_thu=yes`): **84** nhánh | **50** mục duy nhất (tăng từ 48 | 32).
  - Thiếu nguồn (`thieu_nguon=yes`): **3** nhánh | **3** mục duy nhất (`III.3.2.16–18`).
  - Chưa đối chiếu (`doi_chieu=no`, chỉ lập chỉ mục): **564** nhánh (không tính phủ).
  - Bảng [tan-bien-condition-batches-2026-12-15.csv](tan-bien-condition-batches-2026-12-15.csv): **68** dòng (`67` định vị/rà điều kiện, `63` bài đọc, `61` kiểm thử WASM+DOM, `1` thiếu bản nguồn `III.3.2.16–18`).
- **Tổng kiểm offline cuối trên `09600fd`:** 31 tệp web **221/221**, 13 tệp server **80/80** (gồm `bundle-security` 4/4), kiểm kê Python **2/2**, `pnpm run typecheck` đạt, `pnpm --filter @vanmenh/web build` + `assertBuiltBundleSecurity()` đạt (`index-B9iFv6L2.js` = `226,051 B` < `280,000 B`, `0` `.map`). `UI-20` vẫn giữ `todo`.

## Lô 11 · Cứng hóa logic chọn câu khảo giờ & QA mù Track A (`3e62660`, `T-UI20-B11`)

- **Logic chọn câu và bất biến bỏ qua (`api/_lib/rectification.ts`):** `selectNextQuestionWithDisambiguation` và `buildServerRectificationPayload` luôn loại `SOMATIC_APPEARANCE` (kể cả khi `skippedQuestionIds` bỏ trống/không truyền), không chọn câu IG=0, ưu tiên trục dễ nhớ (`RETRODICTIVE_EVENTS` → `KINSHIP_ORIGIN` → `PERSONALITY_SHADOW`) mà không giảm độ phân tách ứng viên hay đối đầu Top-2, giữ nguyên mọi trường điểm/xếp hạng/trạng thái khi bỏ qua và không bao giờ hỏi lại câu đã bỏ qua hoặc đã trả lời; chứng cứ yếu/phẳng/mâu thuẫn/0 câu thực chất không tự chốt giờ.
- **Kiểm thử & QA mù độc lập (`3e62660`):** 8 tệp server **50/50** (0 fail, 0 skip: `rectification_contract` 5, `rectification-engine` 5, `rectification_multitier` 5, `rectification-nolock-hardening` 4, `rectification-selection-logic` 8, `ui20-independent-hour-flow-qa` 9, `invariant-invariance` 8, `ui20-blind-agent-qa` 6) + 5 tệp web **28/28** (0 fail, 0 skip: `ui20-blind-e2e-reading-qa` 1, `ui20-independent-hour-flow-qa` 9, `hour-integrity-hardening` 7, `date-only-wasm` 1, `step2-rectification` 10) + `pnpm run typecheck` **exit 0**. `UI-20` vẫn giữ `todo`.


