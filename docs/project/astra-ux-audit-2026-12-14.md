# Audit Astra: Luận giải, khảo giờ sinh và công cụ

> Báo cáo audit do chủ dự án cung cấp. Kết quả trình duyệt thuộc `e301548`; các bản sửa bên dưới là đề xuất, chưa triển khai hay kiểm thử.
Đã đọc docs/project/HANDOFF.md, chạy localhost tại 127.0.0.1:4386 bằng Chrome với 12 phiên trình duyệt cô lập, chỉ dùng hồ sơ giả lập.
- Repo E:\tuvi-master\vanmenh
- Nhánh codex/reading-release
- HEAD e30154841364d821efb1018ae2d62b671f9976f1
Cả 85 tệp frontend đang phục vụ đều khớp với kết quả build trong bộ nhớ từ mã hiện tại. Cây Git sạch trước và sau audit.

## Ba phát hiện quan trọng nhất


### 1. Tình cảm — hệ thống đã biết hai lá số khác nhau ở đâu, nhưng bỏ qua sự khác biệt khi đưa lời khuyên

Đã tái hiện. Vì chưa có ngày sinh của lần thử trước, tôi dùng hồ sơ nam, 24/01/1995 dương lịch, Hà Nội, Nam Phái, giờ đồng hồ, xem năm 2026. Đổi giờ ngay trên cùng hồ sơ theo thứ tự 08:00 → 20:00 → 08:00.

| Nội dung | 08:00 | 20:00 |
| --- | --- | --- |
| Mở đầu | Yên tâm khi chuẩn bị sẵn cho điều bất ngờ | Thường lắng nghe cả hai phía khi bất đồng |
| Đại hạn | 2017–2026, 24–33 tuổi | 2019–2028, 26–35 tuổi |
| Phu Thê | Mùi | Sửu |
| Chính tinh | Phá Quân vượng Hóa Quyền, Tử Vi đắc | Tham Lang miếu, Vũ Khúc miếu Hóa Khoa |
| Điểm gốc | 69/100 | 69/100 |
| Đoạn luận chi tiết | Khó hòa hợp khi chia sẻ quyết định hằng ngày | Cần thời gian hiểu khác biệt trước khi gắn bó |

Câu ngoài thẻ giống hệt nhau ở cả hai giờ.
Rủ người ấy thử một hoạt động cả hai chưa từng làm cùng nhau.

Mở thẻ, cả hai cùng được khuyên kể một việc muốn làm chung tuần này và tránh cho rằng đối phương đã hiểu mong muốn chưa nói ra.

Đổi lại 08:00 khôi phục đúng dữ liệu ban đầu. Không thấy dấu hiệu giữ nhầm lá số cũ trong ca này.

#### Truy ngược từ câu hiển thị


| Vị trí | Hành vi đã kiểm chứng |
| --- | --- |
| [PlainReadingView.tsx (line 194)](../../apps/web/src/components/plain-reading/PlainReadingView.tsx#L194) | Hiển thị oneLineSummaryVi trên thẻ. |
| [plainVietnameseTranslator.ts (line 311)](../../apps/web/src/components/plain-reading/plainVietnameseTranslator.ts#L311) | buildPlainReadingModel lấy đúng cung Phu Thê và gọi buildLifeCard. |
| [readingCopy.ts (line 130)](../../apps/web/src/components/plain-reading/readingCopy.ts#L130) | cueFor lấy chính tinh đầu tiên có trong bảng diễn giải. Nếu vô chính diệu thì dùng sao mượn. |
| [readingCopy.ts (line 168)](../../apps/web/src/components/plain-reading/readingCopy.ts#L168) | Phá Quân và Tham Lang cùng thuộc nhóm explore, nên cùng nhận một câu về thử hoạt động mới. |
| [plainVietnameseTranslator.ts (line 254)](../../apps/web/src/components/plain-reading/plainVietnameseTranslator.ts#L254) | buildLifeCard lấy câu ngoài thẻ theo nhóm trên. Hai danh sách Nên/Tránh lấy nguyên câu cố định của chủ đề. |

Trong khi đó, [directNotes (line 65)](../../shared/palaceContext.ts#L65) đã nhận diện đúng tổ hợp hai chính tinh và địa chi. [pairReadings.ts (line 13)](../../shared/pairReadings.ts#L13) và [dòng 66 (line 66)](../../shared/pairReadings.ts#L66) có hai luật riêng, tương ứng Tân Biên II mục 14.1 và 14.4.

Tôi cũng mở Toàn bàn 12 cung, xem cơ sở học thuật và xác nhận hai luật này thực sự xuất hiện trên màn hình.

Một lỗi bổ sung đã chứng minh được bằng phép thử trong bộ nhớ. Đảo thứ tự hai chính tinh, giữ nguyên mọi dữ kiện khác, lời khuyên lập tức đổi ở cả hai hồ sơ, trong khi đoạn luận chi tiết đứng yên. Thứ tự phần tử trong mảng đang ảnh hưởng đến ý nghĩa lời khuyên.

#### Các ca đối chứng


| Ca giả lập | Kết quả |
| --- | --- |
| 24/01/1995, 08:00, chỉ đổi tên Mẫu A → Mẫu C | Toàn bộ dữ liệu Phu Thê và nội dung thẻ giữ nguyên. Đạt. |
| 15/05/1995, 08:00 → 20:00 | Thái Âm chuyển sang Phá Quân – Vũ Khúc. Câu ngoài thẻ đổi, hai mục Nên/Tránh vẫn lặp. |
| 15/09/1995, 08:00 → 20:00 | Cùng Cự Môn – Thiên Cơ, cùng Hóa Lộc và Địa Kiếp, cùng luật 14.6. Lặp nhận xét chính ở đây có cơ sở, dù một số phụ tinh và điểm gốc khác nhau. |


#### Hai mẫu trước và sau

Đây là câu đề xuất theo đúng hai luật đã thấy trong ứng dụng. Các ví dụ hành động là diễn giải đời thường.

08:00 — Phu Thê tại Mùi, Tử Vi – Phá Quân

Trước
Rủ người ấy thử một hoạt động cả hai chưa từng làm cùng nhau.

Sau
Khi sống chung, điều dễ khiến hai người vướng mắc là ai được quyết những việc hằng ngày. Bộ Tử Vi – Phá Quân ở cung Phu Thê tại Mùi gợi đúng tình huống này. Nếu hai người thường phải bàn lại từng khoản mua sắm, thử thống nhất khoản nào mỗi người được tự quyết.

20:00 — Phu Thê tại Sửu, Vũ Khúc – Tham Lang

Trước
Rủ người ấy thử một hoạt động cả hai chưa từng làm cùng nhau.

Sau
Hai người có thể cần thêm thời gian để hiểu những khác biệt trước khi tính chuyện lâu dài. Ở cung Phu Thê, Vũ Khúc đi cùng Tham Lang tại Sửu, lại có Đà La, gợi khả năng một bất đồng còn kéo dài qua nhiều lần nói chuyện. Trước khi quyết định về chung nhà, thử chọn một chuyện cả hai vẫn chưa thống nhất và xem mỗi người có thể nhường đến đâu.

Khác biệt cần giữ là cách chia quyền quyết định khi sống chung và việc giải quyết khác biệt trước khi cam kết.

### 2. Khảo giờ — người dùng có thể hết lượt dù chưa cung cấp đủ thông tin

Tôi dùng hồ sơ nam, 15/05/1995 dương lịch, Hà Nội. Các tỷ lệ bên dưới lấy từ kết quả API ứng với thao tác thực tế trên trình duyệt. Chúng biểu thị trọng số nội bộ của mô hình.

#### Luồng A — Hoàn toàn không nhớ giờ

Ban đầu 12 giờ gần như ngang nhau, mỗi giờ 8,33%.

| Câu | Nội dung và đáp án đã chọn | Khả năng phân biệt thực tế |
| --- | --- | --- |
| 1 | Điều định hình bản thân → nghề nghiệp | Thu hẹp còn Dần và Thân cùng khoảng 28,14%. Chưa tách được hai giờ này. |
| 2 | Nghề nghiệp cha mẹ → Không nhớ rõ | Cả 12 điểm giữ nguyên. Bộ đếm vẫn tăng. |
| 3 | Quá trình lập nghiệp → sớm tự lập | Tách được hai giờ. Thân lên 65,44%, Dần còn 10,17%. |
| 4 | Nhóm nghề → kỹ thuật, nghiên cứu | Xuất hiện căn cứ ngược chiều. Thân và Dậu cùng khoảng 38,43%. |
| 5 | Bệnh sử → Không nhớ rõ | Không đổi điểm. Vẫn mất thêm một lượt. |
| 6 | Cách giải tỏa căng thẳng → ở một mình | Không tách được Thân và Dậu. Cả hai còn khoảng 29,63%. |

Sau câu 3 và 5, ứng dụng cho chọn dừng hoặc tiếp tục. Tôi chọn tiếp tục đến hết.

Kết quả màn hình: “Chưa đủ căn cứ để chọn giờ sinh”. Đọc phần chung thành công, không xuất hiện thẻ Tình cảm hay lời luận riêng theo giờ.

Phát lại đúng bốn đáp án có dữ kiện, loại hai đáp án không nhớ, cho phân phối điểm giống hệt cả 12 giờ. Tuy nhiên trạng thái vẫn là IN_PROGRESS, còn lượt hỏi tiếp.

Như vậy hai lần không nhớ đã trực tiếp làm phiên khảo giờ kết thúc sớm hơn.

#### Luồng B — Nhớ buổi sáng, 05:00–11:00

Ban đầu Mão, Thìn và Tỵ cùng 27,86%. Hệ thống vẫn dành trọng số nhỏ cho các giờ ngoài khoảng nhớ.

| Câu | Đáp án | Kết quả |
| --- | --- | --- |
| 1. Nhóm nghề | Kỹ thuật, nghiên cứu | Thìn lên 67,84%. Phân biệt tốt. |
| 2. Con cái | Chưa có con, tập trung công việc | Thìn giảm còn 60,39%. Căn cứ này đi ngược giờ đang dẫn đầu. |
| 3. Vai trò trong gia đình | Quyết định chính về việc lớn | Thìn lên 85,36%. Tỵ đứng sau với 7,24%. |

Ứng dụng dừng sau ba câu, đề xuất giờ Thìn, 07:00–09:00. Tôi không nhận giờ này và chọn đọc phần chung. Hệ thống vẫn cho đọc đúng chế độ chưa xác định giờ.

#### Luồng C — Trả lời mâu thuẫn

Vẫn chọn buổi sáng, sau đó cố ý tạo các tín hiệu không đồng thuận.

| Câu | Đáp án | Kết quả |
| --- | --- | --- |
| 1 | Nghề kỹ thuật | Thìn 67,84%. |
| 2 | Có một con nhỏ | Mão và Thìn cùng 38,54%. |
| 3 | Anh chị em gắn bó, đỡ đần nhau | Hai giờ vẫn ngang nhau, 32,43%. |
| 4 | Làm lâu dài một nơi, rất ít chuyển nhà | Thìn lên 68,08%. |
| 5 | Ít phản ứng với nóng lạnh | Thìn 38,22%, Mão 36,45%. Gần như hòa. |

Sau năm câu, tôi vào Đối chiếu thêm, nhập ba mốc chuyển nhà 2021, 2023, 2025, trái với lời khai ít di chuyển. Trọng số Mão lần lượt thành 66,65%, 56,89% và 87,09%.

Tôi chọn “Chưa rõ, xem kết quả” ở câu so hai chân dung. Điểm không đổi. Ứng dụng vẫn báo chưa đủ căn cứ.

Đây là hành vi nên giữ. Trong tám căn cứ có trọng số, chỉ bốn ủng hộ Mão và ba phản đối Mão. Điểm cao riêng lẻ chưa đủ để đề xuất giờ.

#### Nguyên nhân trong code

- [Step2Rectification.tsx (line 57)](../../apps/web/src/components/Step2Rectification.tsx#L57) đặt mốc nghỉ tại 3 và 5 câu, giới hạn 6 câu khi không nhớ giờ và 5 câu khi nhớ khoảng.
- [useEastRectification.ts (line 95)](../../apps/web/src/east/useEastRectification.ts#L95) đưa mọi lựa chọn vào danh sách đáp án.
- [questionCopy.ts (line 599)](../../apps/web/src/components/rectification/questionCopy.ts#L599) ánh xạ lựa chọn _NA về vóc dáng thành “Dáng người trung bình, không có nét riêng nổi bật”.
- [readingHour.ts (line 22)](../../api/_lib/readingHour.ts#L22) phát lại đáp án và các mốc trước khi dựng kết quả.
- Bộ tính Sovana 8c261b4, rectification_engine.rs, hàm build_server_rectification_payload, lấy số câu từ state.answers.len(). Căn cứ trung tính được loại khỏi việc kiểm tra đồng thuận nhưng vẫn bị tính vào giới hạn câu hỏi.
Tôi đã đối chiếu SHA-256 của WASM đang chạy với bản tích hợp ghi trong hồ sơ dự án.

#### Hai phép thử bổ sung đáng dùng cho PR

Vóc dáng xuất hiện rất sớm. Với cùng hồ sơ không nhớ giờ, chọn ưu tiên hôn nhân ở câu đầu thì câu thứ hai hỏi vóc dáng. Không có nút bỏ qua độc lập. Tôi thoát sang phần chung, không chọn đáp án trung bình.

Mô phỏng trong bộ nhớ, chưa phải chức năng hiện hành:
- Đánh dấu câu về cha mẹ là đã xem, không thêm đáp án, bộ tính chuyển sang câu về quá trình tự lập. Cả 12 điểm giữ nguyên, độ tin cậy vẫn 28,14%, số câu đã trả lời vẫn là 1.
- Loại nhóm vóc dáng và bệnh sử khỏi lượt chọn thử. Câu về quá trình tự lập thay thế được câu vóc dáng, với mức phân biệt dự kiến còn cao hơn, 441 so với 371 millibit.
- Khi chỉ còn một câu giả lập có trọng số giống nhau cho cả 12 giờ, bộ chọn vẫn trả câu đó dù lợi ích thông tin bằng 0.
- API khởi tạo đã nhận được mốc chuyển nhà 2021 khi chưa có đáp án nào. Không cần xây lại cơ chế tính mốc.
Kết luận: Có thể giảm số câu làm phiền mà giữ nguyên phần lớn bộ tính hiện tại.

Chưa có bằng chứng từ các ca giả lập này về khả năng đoán đúng giờ sinh thật.

### 3. Công cụ — Xem theo năm đang đưa ra hai kết quả khác nhau cho cùng một câu hỏi

Cách tái hiện: Nam, 15/05/1995, 08:00, Hà Nội. Mở Xem theo năm, chọn 2026 và mở đủ 12 tháng.

Màn hình ghi:
- Tổng quan năm thuận vào tháng 3 và tháng 10 âm lịch.
- Tháng sáng nhất lại là tháng 1 âm lịch.
- Tháng hiện tại là tháng 12 âm lịch.
Đối chiếu dữ liệu thực tế:

| Tháng âm lịch | Điểm |
| --- | --- |
| T3 | 89 |
| T10 | 86 |
| T1 | 84 |
| T2 | 83 |

API chuyển lịch của chính ứng dụng xác nhận ngày 14/12/2026 là 06/11 âm lịch. Chuyển sang xem năm 2027, màn hình vẫn gọi tháng 12 âm lịch là tháng hiện tại.

Nguyên nhân đã kiểm chứng trong [ExpertOverviewTab.tsx (line 148)](../../apps/web/src/components/expert/ExpertOverviewTab.tsx#L148):
- peakMonth lấy tháng đầu tiên mang nhãn DINH_LOC, thay vì chọn tháng điểm cao nhất.
- lowMonth dùng cách tương tự.
- currentMonthApprox lấy tháng dương lịch từ new Date().getMonth() + 1 rồi dùng như tháng âm lịch.
- Không loại nhãn tháng hiện tại khi đang xem năm khác.
Trong khi đó, API đã có sẵn annualTransitSummary.brightestMonths và defensiveMonths được xếp theo điểm.

Đây là lỗi có thể sửa độc lập ở frontend.

#### Đánh giá từng công cụ đã đi thử


| Công cụ | Câu hỏi cần trả lời và kết quả thực tế | Đề xuất |
| --- | --- | --- |
| Toàn bàn 12 cung | Căn cứ của lời luận nằm ở đâu? Mở được đúng cung Phu Thê, sao và mục nguồn 14.1 hoặc 14.4. | Giữ |
| Xem theo năm | Tháng nào đáng chú ý? Có dữ liệu theo tháng, nhưng chọn sai tháng nổi bật và tháng hiện tại. | Sửa |
| Đọc 6 Chương Sâu | Có thể hiểu sâu hơn chuyện tình cảm không? Chương 4 ở hồ sơ 15/05, 20:00 lặp nhiều ý và lời khuyên của thẻ ngắn. | Gộp phần trùng, giữ căn cứ và ngoại lệ. |
| Hỏi Chuyên Gia | Hỏi nguyên nhân bất đồng và cách chia việc nhà. Hai câu nhận cùng toàn bộ nội dung trả lời, chỉ khác mã bài và câu hỏi được nhắc lại. | Gộp với phần đọc theo chủ đề cho đến khi phân biệt được câu hỏi. |
| Bát Tự | Chưa nhớ giờ thì còn đọc được gì? Hiện đúng ba trụ, ẩn trụ giờ. | Giữ |
| Gieo Quẻ Chu Dịch | Có nên dời lịch họp sang thứ sáu? Lập được quẻ theo thời điểm, nhưng câu hỏi vừa nhập biến mất khi kết quả tải lại. | Để sau |
| Hợp Bàn | Hai hồ sơ khác nhau ở đâu? Chế độ hôn nhân cho 83/100 kèm năm nhóm căn cứ. Thiếu giờ thì chặn đúng. | Giữ phần đối chiếu, giảm nhấn mạnh điểm tổng. |
| Chọn ngày | Trong bảy ngày, ngày nào được xếp cao cho cưới hỏi? Trả về 16/12/2026, 87/100, xem được giờ và lý do. | Giữ |
| Khảo giờ sinh | Có thể thu hẹp giờ sinh đến đâu? Có khả năng phân biệt, nhưng tiêu lượt cho câu không biết. | Sửa |

Hai vấn đề phụ cũng có đường truy mã rõ ràng. [expertQa.ts (line 313)](../../api/_lib/expertQa.ts#L313) xử lý Tình duyên theo các nhánh ý định còn rộng. [BaziLiuyaoPanel.tsx (line 88)](../../apps/web/src/components/BaziLiuyaoPanel.tsx#L88) giữ câu hỏi trong trạng thái cục bộ của thành phần bị tạo lại khi lập quẻ mới.

Chưa thử: AI Agents/MCP, Chiêm tinh Phương Tây, gieo từng hào bằng đồng xu, nhật ký, xuất PDF, chia sẻ, hai chế độ Hợp Bàn còn lại và các chương ngoài chương Tình duyên. Không kết luận về chất lượng những phần này.

## Ba PR đề xuất theo thứ tự

Giữ thứ tự bạn đưa ra. Lỗi Tình cảm ảnh hưởng trực tiếp đến giá trị bài đọc đầu tiên. Khảo giờ quyết định người dùng có đủ căn cứ để đọc bài đó hay không.

### PR 1 — Làm tốt duy nhất thẻ Tình cảm


#### Phạm vi


Dùng cùng một căn cứ để sinh nhận xét ngắn, đoạn giải thích, hành động và phần dẫn nguồn. Ưu tiên luật tổ hợp chính tinh đúng cung, đúng địa chi, sau đó mới xét các điều kiện bổ sung. Bỏ lời khuyên nếu không có căn cứ đủ cụ thể.

Không mở rộng sang ba thẻ còn lại. Không thay điểm số.


#### File dự kiến

- [plainVietnameseTranslator.ts](../../apps/web/src/components/plain-reading/plainVietnameseTranslator.ts)
- [palaceGuide.ts](../../apps/web/src/components/plain-reading/palaceGuide.ts)
- apps/web/src/components/plain-reading/relationshipAdvice.ts — dự kiến tạo riêng cho phần diễn giải.
- [plain-reading-studio-v2.test.tsx](../../apps/web/tests/plain-reading-studio-v2.test.tsx)
Tái sử dụng các luật đã có trong shared/pairReadings.ts và shared/relationship.ts.


#### Điều kiện đạt và test có thể làm PR thất bại

- Hai fixture 24/01 phải phân biệt được quyết định khi sống chung và khác biệt trước cam kết. Chỉ đổi tên sao hay tính từ vẫn trượt.
- Đổi tên hồ sơ hoặc đảo thứ tự hai chính tinh phải giữ nguyên ý nghĩa.
- Cặp 15/09 được phép cùng nhận xét khi cùng luật.
- Thiếu căn cứ thì không sinh danh sách Nên/Tránh cố định.
- Chưa xác định giờ thì không hiện thẻ.

### PR 2 — Khảo giờ bằng mốc nhớ được và bỏ qua thật sự


#### Phạm vi


Đưa mốc năm tự nguyện lên trước câu hỏi mặc định. Ưu tiên chuyển nhà, chuyển việc, thi cử và kết hôn khi người dùng nhớ rõ. Chỉ hỏi vóc dáng hoặc bệnh sử khi còn giá trị phân biệt và người dùng muốn trả lời.

Tách ID câu đã bỏ qua khỏi danh sách đáp án. Dừng khi không còn câu có khả năng phân biệt. Giữ lối đọc phần chung và cơ chế chống chốt giờ khi các căn cứ mâu thuẫn.


#### File dự kiến

- [Step2Rectification.tsx](../../apps/web/src/components/Step2Rectification.tsx)
- [useEastRectification.ts](../../apps/web/src/east/useEastRectification.ts)
- [Refinement.tsx](../../apps/web/src/components/rectification/Refinement.tsx)
- [questionCopy.ts](../../apps/web/src/components/rectification/questionCopy.ts)
- [readingHour.ts](../../api/_lib/readingHour.ts) và [rectification.ts](../../api/_lib/rectification.ts) cho hợp đồng bỏ qua và chọn câu tiếp theo.
- step2-rectification.test.tsx, rectification_contract.test.ts.

#### Điều kiện đạt và test có thể làm PR thất bại

- Bỏ qua câu 12 trong ca A phải chuyển câu, giữ nguyên cả 12 điểm, độ tin cậy, số đáp án và số lượt còn lại.
- Bỏ qua liên tiếp không được quay lại câu cũ hoặc ngầm chọn đáp án trung bình.
- Có mốc chuyển nhà 2021 thì xử lý được ngay khi số đáp án bằng 0.
- Một ngân hàng chỉ còn câu có lợi ích thông tin bằng 0 phải dừng.
- Phát lại ca mâu thuẫn với Mão 87,09% vẫn phải cho đọc phần chung.
- Ca nhớ buổi sáng có căn cứ đủ mạnh vẫn được đề xuất giờ Thìn, người dùng có thể từ chối.

### PR 3 — Sửa Xem theo năm trước khi mở rộng công cụ


#### Phạm vi


Chỉ sửa cách chọn tháng nổi bật và tháng hiện tại. Dùng chung kết quả xếp hạng đã có từ API. Dùng lịch âm Việt Nam cho ngày hiện hành. Không hiển thị tháng hiện tại khi xem năm khác.


#### File dự kiến

- [ExpertOverviewTab.tsx](../../apps/web/src/components/expert/ExpertOverviewTab.tsx)
- [apiClient.ts](../../apps/web/src/lib/apiClient.ts) — tái sử dụng convertCalendar.
- [issue21-annual-focus.test.tsx](../../apps/web/tests/issue21-annual-focus.test.tsx)
- [expert-ui.test.tsx](../../apps/web/tests/expert-ui.test.tsx)

#### Điều kiện đạt và test có thể làm PR thất bại

- Fixture 15/05/1995 lúc 08:00, năm 2026 phải chọn T3 với 89 điểm, không chọn T1 với 84 điểm.
- Cố định ngày 14/12/2026 phải nhận tháng 11 âm lịch.
- Chuyển sang năm 2027 phải bỏ nhãn tháng hiện tại.
- Đảo thứ tự danh sách tháng không được thay đổi kết quả xếp hạng. Khi bằng điểm phải có quy tắc nhất quán.
Trạng thái kết thúc: Đã dừng localhost, đóng các trình duyệt thử nghiệm và kiểm tra lại HEAD cùng Git status. Không sửa code, golden hay tracker. Không commit, push hoặc deploy.
