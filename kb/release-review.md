# Vận Mệnh · Kiểm tra trước phát hành ngày 14/12/2026

**Kết luận hiện tại** — Đạt ngưỡng đo ở máy cục bộ với 2–24 yêu cầu đồng thời. Chưa kiểm chứng trên hạ tầng tương đương production. Chưa deploy.

## Kiểm tra dưới tải

[286 phép đo](chart-concurrency.csv) gồm 5 lần mở tiến trình máy chủ web cục bộ từ bản build. Ba lần đầu nhận các đợt 16, 2, 4, 8, 12 và 16 yêu cầu. Hai lần cuối nhận 24, 8 và 24 yêu cầu. Mỗi đợt phát đồng thời, đợi đủ kết quả rồi mới phát tiếp. Số liệu tính bằng ms theo đồng hồ của máy khách, từ gọi fetch đến đọc và phân tích xong JSON. Không tính thời gian khởi động máy chủ trước khi lắng nghe. P95 dùng thứ hạng làm tròn lên.

| Đồng thời | Số phản hồi hợp lệ | P95 | Chậm nhất |
|---:|---:|---:|---:|
| 2 | 6/6 | 94,69 | 94,69 |
| 4 | 12/12 | 175,05 | 175,05 |
| 8 | 40/40 | 367,90 | 467,71 |
| 12 | 36/36 | 489,94 | 491,05 |
| 16 | 96/96 | 906,01 | 1.075,50 |
| 24 | 96/96 | 1.130,98 | 1.250,88 |
| Tổng | 286/286 | 1.019,89 | 1.250,88 |

Mỗi phản hồi phải có HTTP 200, đúng tuổi âm của hồ sơ, 12 cung và 1.863 quy tắc. Không tăng hạn mức API. Dùng các hồ sơ tổng hợp đã biết giờ, cả hai giới và hai cấu hình. Hồ sơ khác nhau trong cùng lần chạy, được lặp lại khi mở máy chủ mới. Đây là tải theo đợt, không đại diện cho lưu lượng duy trì, mạng công cộng, thời gian khởi tạo dịch vụ serverless hoặc người dùng đồng thời trên toàn hệ thống. Tái lập sau build bằng `node scripts/chart-concurrency.mjs`. Có thể đặt CHART_LOAD_CSV để lưu kết quả.

## Đối chiếu miếu, vượng, đắc, bình, hãm

[Bảng từng quy tắc](brightness-review.csv) bao gồm 336 dòng, lọc cột “Trong 277 dòng ban đầu” theo “Có” để xem nhóm cần kiểm tra. Sau khi chạy `python scripts/review-sources.py`, chạy `python scripts/check-brightness.py` với PyMuPDF và kho tài liệu gốc. Mốc dòng tính theo LF. Số trang PDF tính từ 1 trong từng tệp.

- Đã khớp 56 dòng phân loại ở phần II mục 3 của TanBien_02.pdf với 14 sao × 12 chi. Đối chiếu bảng Nam Phái của Sovana, dữ liệu WASM và gói kernel. Tệp PDF trang 6, trang in 36, mục 3.7 ghi Thiên Phủ tại Sửu là Bình, Mùi là Đắc. Giá trị cũ ở cả hai là Miếu. Bảng Toàn Thư giữ nguyên.
- Trong 277 dòng, 248 dòng có các mức tồn tại cho sao tương ứng. 24 dòng Tử Vi hoặc Thiên Phủ từng cho phép Hãm và nhận cả trường hợp gặp Tuần, Triệt dù ở vị trí sáng. Đã tách ảnh hưởng án ngữ khỏi điều kiện độ sáng. 5 dòng Thất Sát đã loại mức Bình. Không còn điều kiện độ sáng không tồn tại trong 336 dòng.
- Đã định vị mục luận tương ứng cho từng dòng, bao gồm trường hợp sách xét nhóm ở Nô Bộc. Các ví dụ đời sống là diễn giải của phần mềm. Đối chiếu độ sáng hoặc tiêu đề không xác minh ngữ nghĩa của mọi kết luận. Cột so chữ dùng từng câu trong kho, đối chiếu đoạn văn theo cung. Không có câu nào trong 277 dòng được xác nhận là trích nguyên văn theo phép kiểm tra này. Không dùng Tật Ách để suy ra bệnh.
- Phu Thê cần phân biệt chính tinh Thất Sát với sáu phụ tinh Kình, Đà, Hỏa, Linh, Không, Kiếp. TanBien_05.pdf, trang PDF 33, mục 14.13 và phần Sát Tinh lưu ý cả khả năng bất hòa khi có sao sáng. Đã sửa nhãn thuận của CT-151 và ST-027, đối chiếu thêm Cự Môn, Phá Quân và Tham Lang. Điểm tổng hợp không phải xác suất hạnh phúc.
- [Sổ đối chiếu mở rộng](evidence-ledger.csv) hiện gồm 780 mục. Các nhận xét tìm từ khóa cũ chỉ là bước chọn mẫu. Để kiểm tra độ sáng dùng bảng 336 dòng ở trên.

## Kiểm thử bản cuối

Lần chạy đầu của `pnpm run verify:lockstep` ở Sovana có 992 sai lệch khi so sánh kết quả chấm cung. Đã biên dịch lại thư viện Rust cho Python từ cùng mã nguồn và bổ sung libunwind.dll của LLVM-MinGW bên cạnh thư viện cục bộ. Thư viện biên dịch nằm trong thư mục build được Git bỏ qua. Kiểm tra lại đạt 0 sai lệch với 2.520 lá số được chấm điểm, 1.200 mẫu toàn hệ thống, 73.414 ngày và 10.000 mẫu biên. Không thay ngưỡng hoặc bỏ trường dữ liệu nào trong phép so sánh.

Web 272 đạt. Máy chủ 192 đạt, bài so sánh tùy chọn với hệ cũ không bật. Bộ so sánh độc lập 10/10 đạt sau khi cập nhật đúng một giá trị Thiên Phủ ở Sửu trong dữ liệu mẫu. Có thêm kiểm thử lập lá số thực tế cho Sửu và Mùi. Build, kiểm tra kiểu, kiểm tra dữ liệu đều đạt. Kiểm tra tại 360, 390, 1280 và 1440 px không có lỗi Axe nghiêm trọng, tràn ngang hay lỗi console.

---

## Lịch sử trước khi kiểm tra tải đồng thời

### Đợt kiểm tra tuần tự

**Chưa duyệt phát hành toàn bộ nội dung.** Bản hiện tại đạt ngưỡng tốc độ trong các phép thử cục bộ. Chưa có phép đo hạ tầng production hoặc kết quả thẩm định ngữ nghĩa cho mọi nhận định. Không triển khai lên máy chủ.

## Thời gian lập lá số

[Phép đo cuối, đơn vị ms](release-latency.csv) gồm 10 lần chạy riêng bằng Vitest, mỗi lượt có 13 hồ sơ biết giờ và 4 hồ sơ bổ sung (nữ thuộc hai hệ, giờ theo khoảng và không biết giờ). Các lần gọi tuần tự. Mỗi đợt bắt đầu bằng hồ sơ mới, không lưu kết quả lá số. Không bỏ giá trị ngoại lệ.

| Cách gọi | Dưới 1.500 ms | P95 | Chậm nhất |
|---|---:|---:|---:|
| Gọi trực tiếp trình xử lý | 170/170 | 222,747 | 305,935 |
| Qua HTTP đến máy chủ cục bộ | 17/17 | 318,482 | 318,482 |

P95 dùng thứ hạng làm tròn lên. Đo từ lúc gửi yêu cầu đã tạo đến khi đọc hết phản hồi. Lần đầu tính cả nạp dữ liệu và khởi tạo WASM theo nhu cầu, không tính thời gian khởi động Node hoặc nhập mô-đun. HTTP chạy sau khi máy chủ đã lắng nghe. Thời gian trả kết quả khi chưa rõ giờ sinh bao gồm việc che thông tin chưa đủ cơ sở. Không so sánh tốc độ của hồ sơ này với hồ sơ đầy đủ. Phép thử không đo tải đồng thời hoặc mạng công cộng.

Giữ ngưỡng cho từng phản hồi thành công. Chạy lại bằng `pnpm exec vitest run --config vitest.latency.config.ts`. Đặt CHART_TIMINGS để lưu kết quả. Để đo HTTP, chạy `node apps/web/scripts/serve-e2e.mjs --port 47863` sau build và đặt CHART_LOOPBACK_PORT=47863 trong môi trường chạy bài thử. Không đặt biến này khi đo trực tiếp.

Bộ tính nhận điều kiện, mã quy tắc và thông tin lọc. API gắn lại nội dung theo mã đã khớp trước khi băm, lấy giao giữa các giờ hoặc lập lời luận. Kiểm thử tính tương đương so sánh toàn bộ báo cáo ở 3 lá số với 2 tập quy tắc.

## Đối chiếu nguồn

[Bảng 779 dòng](evidence-ledger.csv) là kết quả tra cứu theo ID. [Bảng cũ](source-review.csv) giữ lại điều kiện trước khi sửa. Tạo lại bảng mới bằng `python scripts/review-sources.py` từ thư mục vanmenh, với thư mục knowledge bên cạnh. Dòng tính từ 1 theo ký tự LF. Cột điều kiện mô tả kho đã biên dịch trước điều chỉnh tại API. Cột lời khuyên là văn bản hiện đại. Việc dẫn đúng mục không xác nhận mọi hệ quả trong lời luận.

- Kho 1.863 dòng gồm 1.108 có nhãn verified, 748 tổng hợp và 7 tranh luận. Khi nạp, API còn hạ 24 dòng có dẫn nguồn hỗn hợp Tân Biên xuống tổng hợp. Bảng mới gồm 772 tổng hợp khi chạy và 7 tranh luận. 1.084 dòng còn lại giữ nhãn trước đây, chưa được kiểm lại toàn bộ trong đợt này.
- 330 dòng khớp chủ đề sao và cung. Trong đó 277 dòng chưa thấy đủ từ chỉ độ sáng trong phạm vi tra cứu hẹp. Đây là đầu mối cần đọc thêm, không chứng minh sách phủ định nhận định. 6 dòng chỉ tìm được mục ở sách khác. 24 dòng ngoại suy từ trường hợp vô chính diệu.
- 192 dòng kết hợp Tử Vi với Bát Tự. 40 dòng Bắc Phái có nguyên lý nền nhưng chưa có đoạn nguyên tác xác nhận trọn phép suy luận. 60 dòng Trung Châu tương ứng 30 mục trong sách, cần phân biệt từng chi với cặp địa chi.
- 75 dòng cách cục, 13 dòng bảng an sao, 32 dòng Lục Hào và 7 dòng tranh luận có chỉ dẫn và giới hạn riêng. Đã hiệu chỉnh điều kiện địa chi của 14 quy tắc. Bảng Tân Biên và khẩu quyết Toàn Thư khác nhau ở tuổi Nhâm. Tên cấu hình không thay thế tên bản sách.
- Chưa thể coi các câu suy luận hiện đại, các điều kiện tổ hợp hoặc quan hệ nhân quả là nguyên văn. Trước khi quảng bá độ chính xác theo sách, cần kiểm tra cả điều kiện thiếu, ngoại lệ và ý nghĩa từng hệ quả, đặc biệt khi nguồn khác nhau. Việc đối chiếu này không chứng minh giá trị dự đoán khoa học.

### Cách đọc các ký hiệu

TT là Toàn Thư, TB là Tân Biên, TC là Trung Châu phái Thâm tạo giảng nghĩa quyển thượng, NL là Tử Vi Nghiệm Lý Toàn Thư, TS là Tăng San Bốc Dịch, NH là Uyên Hải Tử Bình. Đường dẫn từng bản văn nằm trong biến files của tập lệnh. TB với số có dấu chấm chỉ số mục. HK chỉ các mục [Hoàng Kim Sách](https://zh.wikisource.org/zh-hant/黄金策). BP chỉ hướng tra cứu [Bốc Phệ Chính Tông](https://www.shidianguji.com/zh/book/HY1439/chapter/1m70sjvid296o), số 18 chỉ nhóm Thập bát vấn đáp, 9 và 13 là mục về Nguyệt phá và vượng suy trong Thập bát luận. Các đầu mối trực tuyến chưa được xác thực từng câu.

## Kiểm thử

Máy chủ 190 đạt, 1 bài so sánh Sovana cũ không bật theo cấu hình. Web 271 đạt. Build, kiểm tra kiểu và kiểm tra dữ liệu đạt. Có cảnh báo mô phỏng âm thanh trong jsdom. Không có thử nghiệm người dùng thật.

---

## Lịch sử trước lần tối ưu cuối

## API lập lá số

Chạy pnpm exec vitest run --config vitest.latency.config.ts ở 8 tiến trình riêng. Đồng hồ bắt đầu khi gọi fetch sau khi import mô-đun và kết thúc sau khi đọc thân phản hồi. Không tính mạng, khởi động máy chủ hay nạp mã. Một số đợt chạy cùng tác vụ kiểm thử khác. 102/104 lượt dưới 1500 ms. P95 theo thứ hạng gần nhất 761.7 ms. Chưa đạt mục tiêu cho từng lượt. Cần đo lại dưới tải đại diện trên môi trường tương đương máy chủ thật.

Mỗi hàng là một lần khởi chạy, từ trái sang phải là lần đầu và 12 hồ sơ khác nhau, đơn vị ms.

```
712.7 698.2 254.5 496.6 405.6 379.0 247.9 204.0 258.3 212.9 191.2 184.9 170.4
1363.1 676.8 268.8 151.2 173.6 412.3 364.5 281.1 291.5 676.2 384.9 122.3 117.9
1929.6 372.1 761.3 348.6 143.0 124.5 194.5 361.9 405.2 195.6 170.3 183.6 217.3
761.7 283.4 225.8 342.6 373.9 318.2 233.0 246.1 180.3 190.7 164.9 150.6 137.9
793.8 350.9 239.7 209.7 244.0 245.6 260.6 263.5 173.3 178.7 404.4 246.2 260.2
479.1 126.9 202.9 1535.5 242.4 156.1 138.7 151.2 126.8 128.9 131.0 126.0 114.3
1183.3 173.0 194.2 192.0 175.0 202.6 173.3 225.7 204.0 165.5 188.2 158.1 123.2
649.3 191.1 144.6 137.5 136.2 146.3 154.6 291.5 351.1 160.9 136.0 122.0 124.0
```

## Luận giải

Xem source-review.csv cho 647 diễn giải trước đây thiếu trạng thái và 7 trường hợp tranh luận. Điều kiện trong bảng là bản kho trước hiệu chỉnh API. Số dòng Toàn Thư tính từ 1 theo zh_ziwei_doushu_quanshu.md. Tân Biên dùng vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md. Đối chiếu tự động tên sao và cung khớp 330 mục. 144 mục chỉ xác định được tiêu đề cung. 1 mục Cự Cơ bổ sung điều kiện Mão, Dậu. 172 mục chưa có đoạn gốc xác nhận. Cần thẩm định nội dung và điều kiện từng câu trước khi coi là dẫn chứng nguyên tác. Các tổng hợp liên trường phái phải ghi rõ là tổng hợp. Hai dị bản Tứ Hóa và năm cách cục chưa đủ điều kiện được tách khỏi nhóm thuận và nghịch ở phần giải thích mâu thuẫn.

## Kiểm thử

Bộ server 184 đạt, 1 bỏ qua theo cấu hình so sánh với phiên bản Sovana cũ. Kiểm tra lại 40 bài liên quan API sau thay đổi tải dữ liệu. Kiểm tra nguồn 5 bài sau khi bổ sung mục sách. Web build đạt, kiểm thử phần hướng dẫn và mâu thuẫn 4 bài đạt. Kiểm tra giao diện tự động ở 360, 390, 1280, 1440 px. Không suy rộng thành đánh giá khả năng hiểu của người dùng thật.
