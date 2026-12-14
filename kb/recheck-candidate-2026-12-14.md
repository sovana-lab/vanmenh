# Vận Mệnh: kiểm tra ứng viên phát hành 14/12/2026

**Kết luận: chưa duyệt production.** Không push, không mở PR, không tạo Preview hay deploy. Đối chiếu từ [bàn giao](recheck-2026-12-14.md), tách từ `1fe7f12` để không sửa checkout mà phiên Codex khác đang dùng. Phần sửa nội dung nằm trong `2f357de`.

## Phạm vi đối chiếu

- [Kiểm kê đầu ra hiệu lực](open-evidence-inventory.csv) xuất từ API sau các lớp hiệu chỉnh. Trong 172 dòng lịch sử, không còn dòng nào giữ nguyên lời cũ. Đợt này đối chiếu 46 dòng cuối còn nguyên (29 giao thoa, 16 Lục Hào, CC-010), rồi ghi quan sát và giới hạn theo từng ID trong [bảng hiệu chỉnh](src/remaining-evidence-review.mjs). Điều này không xác nhận trọn ngữ nghĩa 126 lời đã đổi trước đó hoặc toàn bộ 1.863 quy tắc.
- 12 dòng Tật Ách liền kề (CR-109–120) từng gắn trạng thái lá số với sức đề kháng, mệt mỏi hoặc mốc tuổi. Mục Tật Ách của Toàn Thư và Uyên Hải về nhật chủ/nguyệt lệnh xét hai vấn đề riêng. Đã bỏ suy luận sức khỏe; giữ các điều kiện thực sự kiểm tra.
- LY-044, 045 và 062 trùng điều kiện máy với LY-018, 019 và 021. Các đoạn về hồi đầu sinh/khắc tại một hào và đoạn luận cả quẻ biến không cùng phạm vi. Đã thống nhất cách trình bày trung tính; không suy hào Ứng là Kỵ Thần từ cờ Thế–Ứng. Tổng cộng đổi 61 nội dung, không đổi mã, điều kiện, trọng số hay số quy tắc. Nhãn trung tính thay cho cát/hung ở những nơi nguồn chưa đủ.
- CC-010 đối chiếu trực tiếp PDF: Tân Biên 02 trang PDF 7 (§3.11) và 38; Tân Biên 03 trang 11; Tân Biên 06 trang 11 (§20.10). Mục độ sáng khác với điều kiện Lộc–Mã/Lộc–Quyền và các sao hội hợp; không suy ra nghề hiện đại ở Dần/Thân.

## Trích dẫn Lục Hào còn chặn phát hành

[Bảng sàng lọc](liuyao-quote-screen.csv) trên ứng viên này có 55 trích đoạn Hán; 10 tìm thấy từng mảnh trong bản địa phương, 45 cần đọc tay. Số 45 là số mục của sàng lọc, không phải số câu sai: sai khác dị thể, OCR, dấu lược và ấn bản đều có thể ảnh hưởng. Đã rà thủ công theo các nhóm dưới đây; chưa chuyển những kết quả tập này thành thay đổi runtime. Nguyên văn khác với diễn giải và khác với bằng chứng cho điều kiện máy hoặc kết quả đời thực.

| Mục | Đối chiếu với sách | Phần còn thiếu |
|---|---|---|
| 033, 036, 037, 041 | Tăng San bản địa phương dòng 251–255, 342–350, 5358–5360. 033 và 037 khớp các đoạn có dấu lược sau khi xét dị thể nhẹ; bản quét quyển 2 cũng có cụm chữ Tĩnh ở 036 mà bản địa phương thiếu. | 036 còn khác phần sau giữa bản trích và bản đối chiếu; 041 có phần diễn ý ghép vào đầu câu. Chỉ trích một ấn bản rõ ràng hoặc ghi là diễn ý. |
| 046–047 | Tăng San 5938–5946 nói vị trí Thế–Ứng; 2833 và 3460 có bối cảnh riêng. Mai Hoa 1183 có mục Thể–Dụng nhưng câu đang trích lược mất một cụm. | Một cờ sinh/động không xác minh chuyện hợp tác, tiến trình đời thật hoặc việc đã chạy đầy đủ một phương pháp Mai Hoa. |
| 053–058 | Tăng San 315–350, 836, 6004–6008: chọn Dụng theo câu hỏi; khi cần mới xét ngày/tháng hoặc Phục, kèm điều kiện và ngoại lệ. | Bỏ bảo đảm cát, nhiều lựa chọn, cơ hội ẩn hay không thể xuất hiện. 055 ghi hai hào nhưng máy kiểm tra hơn một; 058 bỏ điều kiện vượng của Phi trong lời trích. |
| 059–061, 063–064 | Tăng San 4539–4560, 5938–5946, 6019 và ví dụ 3460; Bốc Phệ Chính Tông quyển 1, mục Thế Ứng Sinh Khắc Không Vong Động Tĩnh Quyết. | Máy chủ yếu kiểm tra sinh/khắc hoặc động của Thế–Ứng, không xác nhận Nguyên, Kỵ hay Cừu trong việc hỏi. Không suy ra ý định, tài trợ hay tranh chấp. |
| 065–070 | Tăng San 251–255, 4877, 5226–5228 phân biệt ám động, nhật phá, sinh trợ và tính gấp. | Nhãn cứu Phá không xác nhận kết quả. Khi Dụng là Phục, đối chiếu mã nguồn cho thấy bộ dò theo vị trí đi vào danh sách hào lộ; đã tái hiện trên WASM đóng gói. Commit `636df7f` giới hạn 8 quy tắc chẩn đoán Dụng vào trường hợp Dụng là hào lộ. Kiểm thử xác nhận ca Phục ẩn không kích hoạt nhầm, trong khi một ca hào lộ vẫn có thể kích hoạt. Đây là chặn ở ứng dụng; chưa bổ sung chẩn đoán riêng cho Phục Thần trong Sovana. |
| 071–075 | Tăng San 5358–5360; [Tăng San quyển 2, bản chụp](https://commons.wikimedia.org/wiki/File:NLC416-12jh005345-45344_增刪卜易.pdf) có đoạn mở đầu 071 khớp ngoài dấu câu, dù bản địa phương thiếu chữ. | Không gắn xuất/xung Không với giải ngân hoặc kết quả chắc chắn. 072–075 chưa khớp nguyên văn đầy đủ tại các đoạn xét. |
| 076–082 | Tăng San 437–449; [quyển 2, bản phiên](https://www.shidianguji.com/zh/book/SDZJ0627/chapter/1lctz69xc8fey), dòng hiển thị 130, 134–147 và 274–302. | Tiến/Thoái xét hỷ/kỵ; hồi đầu, Mộ, Tuyệt và Động Tán còn có vai trò hoặc ngoại lệ. Cách cài đặt Động Tán rộng hơn câu gốc nói trường hợp hiếm. |
| 083–088 | Quyển 2, mục Lục Hợp/Lục Xung, dòng hiển thị 19–44, 73–111. Có trường hợp chuyển từ khó sang dễ riêng ở 087. | Không đánh đồng Lục Hợp với thuận lợi, Lục Xung với đổ vỡ, hay hóa Lục Hợp nói chung với Xung hóa Hợp. Không dự báo hợp đồng. |
| 089–092 | Quyển 2, mục Phản Phục và Quy Hồn Du Hồn, dòng hiển thị 162–208 và 331–339. Bản chụp nêu tên Tấn và Đại Hữu khác thứ tự ứng dụng đang dùng. | Ghi rõ dị bản/quy ước thay vì đổi bảng theo một bản. Bộ dò có thể gặp ở một nội/ngoại quái, và lời sách còn xét Dụng Thần; không suy chuyện đi xa hay tâm lý. |

Nguồn dòng tính theo LF của các tệp trong kho tài liệu gốc, trừ dòng hiển thị bản phiên và trang PDF đã ghi riêng. Đối chiếu khác ấn bản không đủ để hạ hoặc nâng mọi nhãn tự động. Luồng luận giải thường vẫn có thể gửi `hanziOriginal` của mục biên tập vào giao diện học thuật; nhãn tổng hợp một mình không loại bỏ đoạn trích. Cần sửa từng mục không nguyên văn hoặc thể hiện rõ là diễn ý trước khi công bố rằng các dẫn chứng đã xác minh.

## Các điểm cần chốt trước khi phát hành

- **Nội dung:** 45 mục nêu trên cần quyết định ở cấp từng câu trích. Với CR-157–168, Toàn Thư 3192–3209 xét từng sao/vị trí, Uyên Hải 110–114 và 421 trở đi xét riêng Bát Tự. Các điều kiện đang dùng không chứng minh khả năng sở hữu bất động sản, khuyến nghị đầu tư hoặc mốc tuổi 30. Cần giới hạn lời hiển thị trước khi dùng cho quyết định tài chính. Đối chiếu sách cổ không phải kiểm định khả năng dự đoán.
- **Hạ tầng:** Vercel báo alias production đang trỏ tới deploy READY từ CLI, không có Git SHA để nối với ứng viên này. Kết quả cục bộ không xác nhận gói Vercel, mạng, khởi động serverless, giới hạn vận hành hay tích hợp dịch vụ thật.
- **Thiết bị và quy trình phát hành:** Kiểm thử tự động không thay kiểm thử thiết bị thật Galaxy A03s theo DESIGN.md. Không xác nhận được thiết bị đích qua ADB; không mở trình duyệt trên thiết bị khác. Preview đúng commit, kết quả CI/review và phê duyệt vẫn chưa có cho ứng viên này. Không dùng kết quả của bản production hiện hành thay cho các bước đó.

## Kết quả chạy lại trên ứng viên

| Cổng | Kết quả |
|---|---|
| Kiểm tra dữ liệu | Đạt: 1.863 quy tắc, 64 quẻ/384 hào/2 hào bổ sung, 96 câu hỏi khảo giờ; kiểm tra CRLF trên Windows không còn báo khác giả. |
| Kiểm tra kiểu và build | Đạt. Bundle chính 249.355 B, 0 source map; kiểm tra gói phân phối đạt. |
| Web | 322/322 trên cùng mã ứng dụng web; jsdom có các thông báo mô phỏng phương tiện nhưng bộ test kết thúc thành công. |
| Differential | 10/10 với `PYTHONUTF8=1` và đủ các thư viện/hệ đối chiếu của workspace bên cạnh. Đợt đầu thiếu chúng nên 3 ca được bỏ qua; lần chạy đủ mới được tính. |
| Server | 240/240 trên bản có chặn lỗi Dụng Thần, bật `VERIFY_SIBLING_SOVANA=1` và `PYTHONUTF8=1` sau khi đã build. Gồm kiểm thử guardrail cục bộ. |
| Playwright + Axe 4 kích thước | 1440, 1280, 390 và 360 px đạt, không có lỗi Axe nghiêm trọng, tràn ngang hay lỗi console theo bài kiểm tra. Kết quả này không thay cho toàn bộ luồng E2E hoặc kiểm thử trên thiết bị thật. |

Bài E2E API đã qua kiểm tra tuyến và header sau khi sửa máy chủ cục bộ bỏ sót tuyến động `/api/expert/:action`. Đã cập nhật các kiểm tra giao diện cũ để thử phông Hán ở ngữ cảnh học thuật, tắt nhạc bằng công tắc chính và thử đúng giao diện Sơn Mài mặc định rồi mới bật Hoàng Giấy. Không đổi giao diện sản phẩm hoặc tuyến Vercel để làm xanh bài test.

### Độ trễ localhost, mã ứng viên `bd5dd06`

| Kịch bản | Hợp lệ | P95 | Chậm nhất | Lượt từ 1.500 ms |
|---|---:|---:|---:|---:|
| [12 lần lạnh sau khi lắng nghe](recheck-candidate-cold.csv) | 12/12 | 218,95 ms | 218,95 ms | 0 |
| [Đợt 2–24 đồng thời](recheck-candidate-waves.csv) | 286/286 | 971,41 ms | 1.193,23 ms | 0 |
| [8 đồng thời/đợt, 1 phút](recheck-candidate-sustained.csv) | 48/48 | 513,33 ms | 600,06 ms | 0 |

Hồ sơ tổng hợp, chạy riêng không đồng thời với các bộ kiểm thử của checkout này. Phiên Codex khác vẫn có thể dùng cùng máy. Đây là đo HTTP từ máy khách tới localhost, gồm xử lý và nhận JSON; không gồm thời gian máy chủ bắt đầu lắng nghe, mạng công cộng, hoặc cold start của Vercel. Bài một phút không thay đợt năm phút trước đây có 8/240 lượt vượt ngưỡng và không đủ để cam kết mọi yêu cầu production dưới 1.500 ms.

### E2E còn đỏ

`pnpm run test:e2e` trên `bd5dd06`: cổng API/header và bundle đạt; luồng trình duyệt dừng ở Hoàng Giấy trên desktop. Chín điều khiển hiển thị nhỏ hơn dung sai 43,5 × 43,5 px của bài kiểm tra, gồm các nút trợ giúp 20 × 20, nút âm thanh 38 × 38 và liên kết ngôn ngữ cao 34 px. Không nới ngưỡng hoặc bỏ qua lỗi. Luồng chưa đi hết đến mobile; audit Axe bốn viewport không đo cùng điều kiện kích thước. Cần kiểm tra lại vùng bấm ở desktop và mobile, rồi chạy lại E2E.

Không gọi bài smoke guardrail mặc định vào Worker/Vercel đang phục vụ người dùng để thay cho việc xác nhận ứng viên. Cổng guardrail cục bộ nằm trong hồi quy server. Bước tiếp theo trước release: xử lý trích dẫn và giới hạn còn mở; giải quyết cổng kích thước; xin phép tạo Preview đúng commit, thử thiết bị thật và đo tải trên hạ tầng đại diện.
