# Đối chiếu 12 cung ngày 14/12/2026

## Phạm vi và cách đọc

Bảng palace-evidence.csv gồm 42 dòng cho mỗi cung. Có 336 điều kiện độ sáng, 24 điều kiện vô chính diệu và 144 điều kiện song tinh. Bảng giữ lời cũ để truy vết. API tách nhãn cát hung của 504 dòng này khỏi kết luận về cả cung. TRUNG ở đây nghĩa là chỉ xác nhận vị trí, không có nghĩa tốt xấu cân bằng. Bản KB thô vẫn còn nguyên văn cũ. Không dùng trực tiếp bản thô để dựng luận giải.

Bảng sáng kiểm tra 14 chính tinh ở 12 địa chi. Cột PDF của dòng độ sáng chỉ vị trí **mục luận**, còn vị trí bảng sáng nằm ở brightness-review.csv. Với 76 dòng song tinh trong pairReadings.ts, kiểm tra cả hai sao, chi cho phép, mục, số dòng và câu tại trang PDF. Các lời giải là diễn đạt hiện đại có chọn lọc. Trùng đoạn PDF không chứng nhận lời giải thích. 68 dòng còn lại có quyết định riêng trong pair-review.json. Mỗi quyết định được gắn với mã băm điều kiện và lời cũ. Thay đổi một trong hai sẽ yêu cầu rà lại. Các dòng có nhiều vị trí PDF được liệt kê theo thứ tự xuất hiện của đoạn đối chiếu. Không suy số con, bệnh tật hay tuổi thọ từ các đoạn cổ.

## Những khác biệt cần giữ

| Cung | Điều kiện đã tách | Đối chiếu phần II |
|---|---|---|
| Mệnh | Nhật Nguyệt cùng sáng hợp chiếu Mệnh trống khác với một sao ở đối cung. Cự Nhật Lộc cần xét cả Quyền và Phượng. | 4.2.5, 4.2.10 |
| Phụ Mẫu | Khả năng hỗ trợ vật chất khác với hợp tính giữa hai thế hệ. | 5.2.10, 5.2.13, 5.2.15 |
| Phúc Đức | Vũ Tham ở Sửu Mùi có Hỏa hoặc Linh khác với Cự Kỵ. Vô chính diệu có điều kiện riêng. | 6.1.45–46, 6.1.61 |
| Điền Trạch | Cơ Cự tại Mão và Dậu khác nhau. Tách trường hợp Tuần và Triệt cùng án ngữ. | 7.9, 7.32–33 |
| Quan Lộc | Đồng Âm Kình tại Ngọ khác Kình Lực. Có thành tích chưa chắc giữ được vị trí. | 8.25, 8.32, 8.14 |
| Nô Bộc | Tả Hữu Không Kiếp đồng cung khác sao chiếu. Vẫn cần xét Mệnh. | 9.1, 9.2.12 |
| Thiên Di | Uy tín bên ngoài và trở ngại khi đi xa có thể đồng thời xuất hiện. | 10.13, 10.14 |
| Tật Ách | Tách chủ đề cổ khỏi kết luận y khoa. Không hứa miễn bệnh khi có Tuần, Triệt. | 11.1.10, 11.2.11 |
| Tài Bạch | Phân biệt thu và giữ tiền. Hóa Kỵ tại Nhật Nguyệt đồng cung là ngoại lệ cục bộ. | 12.5, 12.13, 12.16 |
| Tử Tức | Tập trung vào cách hai thế hệ ứng xử, bỏ khẳng định về số lượng con. | 13.3.13–14, 13.3.45 |
| Phu Thê | Cự Môn đơn thủ tại Tý, Ngọ, Hợi có thể đẹp đôi nhưng bất hòa. Vũ Phủ cần tách tiền bạc khỏi hòa khí. | 14.10, 14.4 |
| Huynh Đệ | Tách thành tựu từng người khỏi sự hòa thuận. | 15.2.10, 15.2.13–15 |

## Quyết định về 68 dòng song tinh

| Kết quả | Số dòng | Cách dùng |
|---|---:|---|
| Theo chi | 13 | Tách Dần khỏi Thân và Mão khỏi Dậu. |
| Có điều kiện | 22 | Chỉ áp dụng phần có đủ căn cứ. Nếu thiếu can năm, sao hoặc quan hệ cần thiết, không suy thêm. |
| Loại | 20 | Bỏ lời cũ về bệnh, sinh sản, số con, đặc điểm hình thể hoặc dự báo ngoài phạm vi của đoạn sách. |
| Chưa đủ | 12 | Không khẳng định từ hai đoạn nói về từng sao riêng, hoặc tự chọn một nhóm của bảng 9.1. |
| Dị bản | 1 | ST-057. Bản PDF 04 trang 29 và 30 ghi Thìn, Dần ở mục 8.6 và 8.8. Chỉ dùng nhánh Dần. Chưa có căn cứ sửa Thìn thành Thân. |

Các quyết định trên áp dụng cho lời cũ của từng dòng. Một cặp không đạt vẫn có thể có lời giải khác nếu lá số thỏa một điều kiện độc lập. Không dùng số dòng đã đối chiếu làm số dòng được xác nhận đúng.

## Điểm nền trong API Vận Mệnh

Điểm là quy ước phần mềm. Sách không cung cấp thang 100. Nam Phái dùng chung hàm Rust compute_expert_palace_scores_capped tại API, WASM và khi lập lại từng năm. Toàn Thư và Phi Tinh giữ cách chấm nền riêng. Cung có tổ hợp hỗ trợ đặc biệt được so với một lần chạy đối chứng bỏ tác nhân bị trừ tại chính cung ấy. Lấy mức cao hơn để bỏ phạt sai, không tự cộng thưởng. Với cản trở rõ ràng thì dùng mức thấp hơn để tránh thưởng do chính tinh hãm. Không đưa kết quả đối chứng sang điểm của cung khác.

Các trường hợp có xung đột rõ về quan hệ gia đình hoặc cộng sự được giới hạn ở 69, ngay dưới ngưỡng Thuận Lợi 70. Đây là giới hạn biên tập có thể điều chỉnh, chưa được hiệu chuẩn bằng dữ liệu thực nghiệm. Điểm năm giữ biến động theo năm của bộ máy, tính lại từ điểm nền khi nền đổi. Không biến điểm thành xác suất dự báo.

## Ngoại lệ có kiểm thử

- Mục 7.33 ưu tiên trường hợp Điền Trạch bị cả Tuần lẫn Triệt. Tách 7.63 khi vô chính diệu. Không chuyển mô tả siêu nhiên ở 7.62 thành sự kiện.
- Mục 9.1 dùng Mệnh và Nô Bộc, tham chiếu chính tinh đối diện khi cần. Hai sao khác nhóm hoặc độ sáng không đồng nhất không đủ để tự chọn một hàng.
- Mục 10.5 có chữ Tuần lặp ở dòng 10975. Chỉ xét Tuần hoặc Kỵ tại cung, không suy chữ thứ hai là Triệt.
- Mục 15.2.36 có Tang Môn thay cho 15.2.35 khi cùng gặp Tử Vi, Tả Phụ, Hữu Bật.
- Kiểm tra thêm tests/server/pair-score.test.ts về điểm, nhãn, dữ liệu gốc và ranh giới trường phái.

## Hạn chế

Danh sách sao hiển thị theo nơi tọa thủ. Chỉ các tổ hợp đã mã hóa có diễn giải riêng. Nhóm hỗ trợ và trở ngại là gợi ý biên tập, chưa có bảng ngoại lệ đầy đủ cho mọi phụ tinh hay tổ hợp nhiều sao. Các đoạn liên quan Tuần, Triệt được diễn giải thận trọng, chưa mô phỏng mọi trường hợp đảo nghĩa theo từng mục. Bản WASM độc lập và API cùng trả điểm nền, mức biến động năm và điểm năm. Chú thích riêng của Vận Mệnh chỉ đi kèm bản API. Khi xét quá khứ, cung lưu niên được xác định lại theo năm. Sát tinh cố định không tự nó chứng minh một biến cố trong năm. Các ví dụ đời sống không phải là nguyên văn hay bằng chứng dự đoán.

## Tái kiểm tra

Chạy python scripts/check-brightness.py rồi python scripts/check-palace-evidence.py với bộ PDF và bản văn ở thư mục knowledge cùng cấp dự án. Chạy bộ kiểm thử web và máy chủ, đặc biệt palace-context.test.ts, palace-guide.test.ts, tan-bien.test.ts và chart-corpus.test.ts. Đo tải riêng bằng node scripts/chart-concurrency.mjs.

## Phụ tinh và đối chiếu điểm ngày 14/12/2026

- Bản lõi Sovana dcfdcfb. SHA-256 của WASM trong gói web và gói lõi cùng là 8B48E8EE94FC4B5DE7C3FBEDC621FA5A869D12BA36CFD37DE7893F033BD490AD.
- Xem [41 điều kiện đồng cung](auxiliary-evidence.csv). Script check-palace-evidence.py kiểm tra tiêu đề và một dòng nội dung trên trang PDF. Phép kiểm này định vị nguồn, không tự xác nhận nghĩa của từng câu viết lại.
- Với mỗi điều kiện, kiểm tra mọi tập con thiếu sao khi đặt phần còn thiếu ở một trong hai cung tam hợp hoặc xung chiếu. Kiểm tra cả địa chi ngoài phạm vi. Không lấy sao mượn để hoàn tất bộ sao đồng cung.
- Thử hiển thị 1.378 cặp trong 53 yếu tố trên 12 cung với bốn trạng thái Tuần, Triệt (66.144 trường hợp). Thử riêng mọi tập con của Lục Sát và Tứ Hóa cùng bốn trạng thái trên 12 cung (49.152 trường hợp). Hai tập thử có phần giao nhau. Chúng kiểm tra nhận diện, không đại diện cho số luận điểm trong sách.
- Lập lại riêng các năm 2023–2025 ở sáu giờ sinh. So điểm từng cung giữa WASM và API, đối chiếu ba trường điểm lịch sử với cung tương ứng của lá số lập riêng. Bộ lockstep gồm cả 120 mẫu điểm cung và 2.520 lá số được chấm.

## Kiểm thử ngày 14/12/2026

Ba lần chạy scripts/chart-concurrency.mjs trên localhost với 15 lần khởi động máy chủ, giữ giới hạn tần suất mặc định. Đo đến khi đọc xong JSON. Cả 858 phản hồi đều hợp lệ, có 12 cung, 1.863 quy tắc được nạp và điểm nền của ba năm trước khớp theo cung. Dùng lại bộ mẫu giữa các lượt. P95 tính theo thứ hạng làm tròn lên.

| Đồng thời | Yêu cầu | P95 (ms) | Tối đa (ms) | Từ 1.500 ms |
|---:|---:|---:|---:|---:|
| 2 | 18 | 131.58 | 131.58 | 0 |
| 4 | 36 | 218.24 | 235.12 | 0 |
| 8 | 120 | 349.00 | 417.16 | 0 |
| 12 | 108 | 538.90 | 625.98 | 0 |
| 16 | 288 | 793.52 | 1048.47 | 0 |
| 24 | 288 | 1064.88 | 1311.20 | 0 |
| Chung | 858 | 952.07 | 1311.20 | 0 |

Đạt 201 bài máy chủ và chạy riêng lại 7 bài pair-score sau khi thêm phép thử Lục Sát và Tứ Hóa. Đạt 317 bài web và chạy lại 45 bài palace-context sau khi mở rộng phép thử tập con. Đạt 10 bài Rust, 10 bài đối chiếu, typecheck, build và validate:data. Studio ở 360, 390, 1280 và 1440 px không ghi nhận tràn ngang, lỗi console hay lỗi Axe nghiêm trọng trong hành trình kiểm thử.

Đạt ngưỡng hiệu năng trên máy thử. Chưa xác minh độ trễ qua mạng, khởi động lạnh của hạ tầng triển khai hoặc tải duy trì trên môi trường tương đương production. Chưa xác nhận đủ nghĩa riêng cho mọi tổ hợp nhiều sao.

## Kết quả đợt trước

- Typecheck, build, kiểm tra dữ liệu và 10 phép thử đối chiếu đều đạt.
- 199/199 bài máy chủ đạt khi bật VERIFY_SIBLING_SOVANA=1. 316/316 bài web đạt. Kiểm tra Studio tại 360, 390, 1280, 1440 px không thấy tràn ngang, lỗi console hoặc lỗi Axe mức nghiêm trọng trong hành trình đo.
- Đối chiếu mã băm lá số TypeScript và Python theo cả hai chế độ giờ. Bài cũ so hai quy ước khác nhau, có 25 chênh lệch trong 200 mẫu. Bài mới dựng giờ dân dụng từ dữ liệu đầu vào và so cả giờ Mặt Trời thực, khớp 400/400. Phép kiểm này xác nhận cấu trúc lá số, không đánh giá nội dung dự đoán.
- 286 phản hồi đầy đủ qua localhost, P95 950,01 ms, tối đa 1.192,08 ms. Đo bằng scripts/chart-concurrency.mjs. Không suy rộng sang môi trường triển khai thực.

| Đồng thời | Số yêu cầu | P95 (ms) | Lớn nhất (ms) |
|---:|---:|---:|---:|
| 2 | 6 | 136,69 | 136,69 |
| 4 | 12 | 209,55 | 209,55 |
| 8 | 40 | 356,10 | 382,55 |
| 12 | 36 | 499,82 | 536,36 |
| 16 | 96 | 823,68 | 931,78 |
| 24 | 96 | 1.074,38 | 1.192,08 |


## Đối chiếu ngữ nghĩa các mục từ ba sao trở lên trong bảng phụ tinh

Đối chiếu đủ 26 mục có ít nhất ba sao trong bảng điều kiện đồng cung. Cột trang PDF và dòng gốc nằm trong auxiliary-evidence.csv. Phần diễn giải dùng lời hiện đại và lược bỏ dự đoán về tuổi thọ, bệnh tật, định kiến giới và các phán xét đạo đức.

| Mục | Nội dung giữ lại khi đối chiếu |
|---|---|
| 6.1.38 | Luận thuận về phúc và thành tựu trong họ. Bỏ quan hệ nhân quả suy diễn về động lực cá nhân. |
| 6.1.43 | Hai mặt thuận khi xa quê và họ hàng xa cách hoặc bất hòa. Giữ điều kiện Sửu, Mùi. |
| 6.1.49, 6.1.50, 6.1.53 | Họ hàng ly tán hoặc suy giảm sự gắn kết. Bỏ tình huống cụ thể về phân chia việc hoặc nhờ hỗ trợ. |
| 8.20 | Tài lộc, quyền hạn và danh chức. |
| 8.24 | Nhờ người trên dìu dắt để tiến lên. |
| 8.34 | Hùng biện, lập luận và văn chương. |
| 8.35 | Khiếu ca nhạc và văn nghệ. |
| 8.40 | Hai nghề được nêu là y và báo chí. |
| 8.41 | Hai nghề được nêu là cơ khí và vận tải. |
| 8.42 | Công danh có cơ hội sớm thuận lợi. |
| 9.2.4 | Cộng sự có năng lực nhưng dễ lấn quyền, phần về bạn bè thuận. |
| 9.2.13 | Người trợ giúp tận tâm, bạn bè tốt. |
| 10.18 | Gặp người có vị thế giúp đỡ khi ra ngoài. |
| 10.26 | Có duyên gặp gỡ ở xa. |
| 10.30 | Dễ vướng tranh cãi, thị phi. Xác nhận thỏa thuận là gợi ý thực hành. |
| 10.32 | Cẩn trọng nguy cơ bị lừa. Kiểm tra thông tin là gợi ý thực hành. |
| 12.43 | Hao tốn tài chính dù có Hóa Lộc. |
| 12.50 | Tranh chấp tài chính. Làm rõ cách chia tiền là gợi ý thực hành. |
| 12.51 | Tay nghề và nguồn thu từ tay nghề. |
| 14.39 | Luận thuận về phẩm chất và hoàn cảnh phối ngẫu. Bỏ suy diễn về gu của người xem. |
| 14.48 | Duyên gặp ở xa và sự hòa hợp. |
| 15.2.20 | Anh chị em có thể nổi bật về trí tuệ và thành tựu. |
| 15.2.41 | Anh chị em dễ tranh chấp. |
| 15.2.42 | Văn chương và công danh của một người trong số anh chị em. |

Ngoài bảng phụ tinh, đối chiếu thêm các nhận định xuất hiện trong luồng đọc cung. Mệnh với Cơ, Nguyệt cùng Xương, Riêu giữ địa chi Dần/Thân và phân biệt sao chiếu về (dòng 4195–4205). Cự, Nhật ở Dần/Thân gặp Lộc Tồn tại Mệnh và Quyền, Phượng chiếu về giữ cả nhánh có và thiếu hỗ trợ (dòng 5037–5048). Phúc Đức giữ ngoại lệ Hỏa hoặc Linh với Tham, Vũ ở Sửu/Mùi (6.1.45). Quan Lộc giữ riêng Đồng, Âm, Kình ở Ngọ (8.25) và Tham, Hỏa tại Tứ Mộ (19.2.9). Phu Thê giữ khó tìm người phù hợp khi đủ Cự, Hỏa, Linh (14.36). Huynh Đệ giữ hai hướng hòa thuận và bất hòa khi thêm Tang Môn (15.2.35–36).

Phạm vi gồm các mục được liệt kê. Các quy tắc nằm ngoài bảng và tổ hợp phát sinh cần căn cứ riêng khi đưa ra luận điểm cụ thể.


## Kiểm tra bản ứng viên phát hành

Chạy scripts/chart-concurrency.mjs trên localhost với NODE_ENV=production và giới hạn API 60 yêu cầu/phút. Mỗi phép đo tính đến khi đọc xong JSON, đồng thời kiểm tra 12 cung, số quy tắc đã nạp và dữ liệu điểm lịch sử.

- CHART_LOAD_COLD_RUNS=12. Khởi động tiến trình mới cho từng mẫu, gửi yêu cầu lập lá số đầu tiên sau khi máy chủ bắt đầu nghe. Tắt bước gọi health để đo cả khởi tạo dữ liệu và WASM. Thời gian biên dịch của máy chủ thử nghiệm diễn ra trước khi nhận HTTP.
- CHART_LOAD_MINUTES=5. Tải trên cùng tiến trình trong cửa sổ năm phút, tám yêu cầu đồng thời mỗi mười giây, tổng cộng 240 phản hồi. Các sự kiện vượt ngưỡng và phản hồi sai đều làm phép đo thất bại.

| Phép đo | Yêu cầu | P95 (ms) | Tối đa (ms) | Từ 1.500 ms |
|---|---:|---:|---:|---:|
| Khởi động lạnh | 12 | 253.06 | 253.06 | 0 |
| Tải kéo dài | 240 | 355.74 | 508.93 | 0 |

Typecheck, 45 bài palace-context, 7 bài pair-score và đối chiếu vị trí trong PDF đều đạt. Độ trễ mạng và hành vi của máy chủ triển khai thực tế chưa được đo cho bản này. Các số trên xác nhận ngưỡng trong môi trường cục bộ và phạm vi tải đã đo.

Bản dựng cục bộ bằng vercel build --prod hoàn tất. Chạy trực tiếp hàm API trong thư mục bundle.func trả HTTP 200, đủ 1.863 quy tắc và ba năm lịch sử sau 216,38 ms tính từ trước khi nạp mô-đun. Phép thử gói chạy trên Node 24.14.1. Cấu hình hàm do Vercel tạo chỉ định Node 26, nên phép thử này xác nhận cấu trúc gói và đường đọc dữ liệu trên máy thử.

Lặp lại trên Node 26.15.0 với chính gói bundle.func. Cả 12 tiến trình mới trả HTTP 200, đủ 1.863 quy tắc và ba năm lịch sử. Tính từ trước khi nạp mô-đun, yêu cầu chậm nhất là 248,94 ms. Ba đợt gọi cùng tiến trình (24, 16 và 16 yêu cầu đồng thời) trả 56 phản hồi hợp lệ, chậm nhất 930,20 ms ở đợt 24. Phép đo gọi trực tiếp hàm fetch của gói phát hành trên máy cục bộ, không gồm lớp định tuyến của Vercel hay độ trễ mạng.

Bổ sung mục 10.33 về Thiên Di với Tướng Quân, Phục Binh, Hồng Loan và Đào Hoa. Nguồn nhận định chuyện tình cảm dễ rắc rối. Lời nhắc kiểm chứng cam kết là gợi ý thực hành. Bảng đối chiếu hiện có 42 điều kiện, trong đó có 27 mục từ ba sao trở lên. Bộ palace-context đạt 46 bài.

Trên Node 26.15.0, đợt tải HTTP cục bộ trước khi thêm mục 10.33 đạt 240/240 phản hồi trong năm phút, P95 285.31 ms, chậm nhất 454.43 ms. Sau khi thêm mục 10.33, dựng lại gói Vercel thành công. Chạy trực tiếp gói mới đạt 12/12 lần gọi lạnh, chậm nhất 249,38 ms, và 56/56 yêu cầu theo đợt, chậm nhất 1.072,35 ms ở mức 24 đồng thời. Thay đổi mục 10.33 nằm trong lớp diễn giải, không thay đổi bộ lập lá số.

Đối chiếu thêm VM-CC-004 trong kho quy tắc API. Tân Biên II, mục 4.2.1, dòng 3070–3074 yêu cầu Tử Vi tọa Mệnh với Xương, Khúc hội hợp và luận thuận về vật chất. Bản cũ xét ba sao quanh Quan Lộc rồi suy ra năng lực nghề nghiệp. Quy tắc API sửa cung và kiểu tọa thủ, thay diễn giải, giữ nhóm công việc để tra cứu và bỏ tần suất tính trên điều kiện cũ.


Kiểm tra lại bản có các điều kiện cách cục mới (c889ee1). 205/205 bài máy chủ đạt khi bật đối chiếu Sovana. Trên Node 26.15.0, tải HTTP cục bộ 5 phút đạt 240/240 phản hồi, P95 277.52 ms, chậm nhất 464.98 ms. Gói dựng bằng vercel build --prod đạt 12/12 lần gọi lạnh (chậm nhất 255,36 ms) và 56/56 yêu cầu theo đợt (chậm nhất 1.141,01 ms ở mức 24 đồng thời).

Mục 8.27 (dòng 10361–10364) được áp dụng riêng ở Quan Lộc Dần, Thân, Thìn hoặc Tuất. Luồng đọc cung yêu cầu một chính tinh thuộc nhóm Cơ Nguyệt Đồng Lương tại cung và đủ cả nhóm cùng Xương, Khúc, Tả, Hữu trong khu vực đồng cung, tam hợp và xung chiếu. Luận nghề y hoặc dạy học được trình bày như liên hệ trong sách để người đọc tự đối chiếu.

Mục 8.28 (dòng 10367–10369) là nhánh nghề y riêng. Ngoài Cơ, Nguyệt, Đồng, Lương và Tả, Hữu, kiểm tra đủ Khoa, Quang, Quý, Quan, Phúc. Không dùng yêu cầu Xương, Khúc của mục 8.27 để thay thế nhóm sao này.

Mục 8.36 (dòng 10414–10416) liên hệ Hồng, Đào, Riêu, Tấu, Cơ, Vũ với múa, hát và sân khấu. Khi áp dụng, yêu cầu Cơ hoặc Vũ tại Quan Lộc và kiểm tra đủ sáu yếu tố trong phạm vi cung cùng tam hợp, xung chiếu. Đây là cách triển khai thận trọng vì tiêu đề sách liệt kê sao mà không chỉ rõ từng vị trí.

## Phạm vi rà kho quy tắc Nam Phái

Bài kiểm tra tan-bien.test.ts duyệt cây điều kiện của kho gốc, đếm các tên sao và Tứ Hóa khác nhau, kể cả trong nhánh hoặc và điều kiện phủ định. Có 35 bản ghi Nam Phái đạt ngưỡng ba tên. Kiểm tra xác nhận cả 35 bản ghi đến API với câu đã hiệu chỉnh và trạng thái diễn giải biên tập. Đây là danh mục để phát hiện thay đổi phạm vi khi thêm hoặc sửa quy tắc, không phải phép chứng minh tự động cho nghĩa của sách. Bảng phụ tinh riêng hiện ghi 44 điều kiện với vị trí trong PDF.


Bản sản phẩm 91c3359 và bộ kiểm thử với mẫu Phiếm Thủy Đào Hoa đã sửa (84b8542). 221/221 bài máy chủ đạt, có bật đối chiếu Sovana. Dựng gói Vercel cục bộ thành công. Node 26.15.0 gọi gói trực tiếp 12/12 lần lạnh (tối đa 291,30 ms) và 56/56 yêu cầu theo đợt (tối đa 1.093,38 ms ở 24 đồng thời). Tải HTTP cục bộ năm phút đạt 240/240 phản hồi, P95 283.53 ms và tối đa 385.32 ms.

Sau thay đổi gộp nội dung (085c18c), tải HTTP cục bộ năm phút trên Node 26.15.0 đạt 240/240 phản hồi hợp lệ, P95 283.65 ms, tối đa 439.56 ms, với tám yêu cầu đồng thời mỗi mười giây.

Trên commit 05b073b, chạy lại toàn bộ kiểm thử máy chủ với VERIFY_SIBLING_SOVANA=1. Cả 221/221 bài đạt, bao gồm bài đối chiếu Sovana và kiểm tra gộp nội dung trên 200 lá số.

Báo cáo release-review.md ghi 172 dòng chưa tìm được đoạn gốc cho lời kho trước hiệu chỉnh. Danh sách nguồn hiện tại gồm 62 mã CC, 48 mã CR, 32 mã LY và 30 mã CT. CR là quy tắc giao thoa, LY thuộc Lục Hào, còn CT được lớp palaceEvidence thay bằng mô tả vị trí và căn cứ theo cung. Một phần CC đã được sửa riêng. Con số 172 phản ánh dữ liệu trước hiệu chỉnh, chưa thể dùng làm số lượng luận điểm đang hiển thị chưa kiểm chứng. Muốn xác nhận từng mục còn hiệu lực cần đối chiếu kết quả sau cả reviewTanBien và palaceEvidence.
