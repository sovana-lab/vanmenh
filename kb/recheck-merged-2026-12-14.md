# Vận Mệnh · Đối chiếu và kiểm tra bản hợp nhất ngày 14/12/2026

Phạm vi: nhánh `codex/reading-release`, tiếp tục từ `de5d2f9`. Merge `7f35b4a` giữ hai lịch sử, gồm nhánh audit đến `1aba5b0`. Các bảng sinh tự động được tạo lại từ mã đã hợp nhất; số liệu trong [bàn giao trước](recheck-2026-12-14.md) và [audit song song](recheck-candidate-2026-12-14.md) vẫn là số của các mốc tương ứng. Không push, không deploy production hay preview.

## Nguồn và phạm vi kết luận

- [Kiểm kê đầu ra hiệu lực](open-evidence-inventory.csv) có 172 dòng lịch sử; 0 lời còn nguyên so với bảng cũ, 147 điều kiện còn nguyên. Đây là đối chiếu thay đổi, không phải 172 lời được chứng minh.
- Sau khi nhập hai nhánh, còn 40 trích đoạn Lục Hào bị sàng lọc. [Đối chiếu tám chương và các ví dụ liên quan](src/release-liuyao-early-review.mjs) và [các mục Tiến/Thoái đến Quy Hồn](src/release-liuyao-review.mjs) đã tách vị trí, điều kiện máy và giới hạn nguồn. Các dòng bị gắn cờ nay trình bày như diễn ý, không còn dữ liệu gắn nhãn nguyên văn. LY-071 có đoạn đầu khớp một bản chụp khác; bản địa phương có sai khác chữ. Chọn diễn ý, không kết luận trích đoạn ấy là giả.
- [Sàng lọc trích dẫn](liuyao-quote-screen.csv): 10/10 đoạn giữ lại khớp trong **đúng các dòng đã dẫn**, theo thứ tự mảnh trích. Chỉ bỏ dấu câu và chuẩn hóa dấu tự tương thích; không tự khuất lấp dị bản. Dấu lược cho phép bỏ phần giữa, không cho phép đảo trật tự hoặc ráp một cụm bắc qua hai khoảng dòng rời. Các mục giữ lại vẫn là diễn giải biên tập: một đoạn nguồn khớp không xác nhận diễn giải hiện đại, điều kiện máy hay khả năng dự đoán.
- Lý do các sửa đổi trọng tâm: Tăng San dòng 437–449 xét hỷ/kỵ trước khi luận Tiến/Thoái; dòng 5250 nói Động Tán là ngoại lệ hơn là mọi hào yếu bị xung; 4942–4946, 4972 và 5128–5130 phân biệt Lục Hợp/Lục Xung theo loại việc và Dụng Thần. Dòng 5507/5509/5513 mô tả Du Hồn/Quy Hồn trong bản đối chiếu; không suy thành lời khuyên đi xa hay mua nhà. Mai Hoa dòng 1187 xét Thể–Dụng ở cấp quái; quan hệ Thế–Ứng theo hào không chạy phương pháp ấy.
- CR-157–168 Điền Trạch giờ chỉ nêu những điều kiện Tử Vi và Bát Tự được phát hiện, không suy ra mua/bán/giữ tài sản, khả năng tích lũy hay mốc tuổi. Các dòng Toàn Thư 3192–3209 là luận riêng từng sao; Uyên Hải xét nhật chủ, nguyệt lệnh hoặc Chính Tài theo hệ riêng. Cùng cơ chế giữ 12 mục Tật Ách trung tính như nhánh audit. Các điều kiện `OR` không được kể như hội đủ mọi sao.
- So với `7f35b4a`, có 55 thay đổi lời, nhãn, trích dẫn hoặc lời khuyên: 40 Lục Hào, 12 Điền Trạch và 3 lời khuyên Điền Trạch đã rà trước đó. So cấu trúc JSON xác nhận không đổi ID, điều kiện hay trọng số trong đợt 55 mục. Riêng chặn 8 điều kiện chẩn đoán hào lộ/Phục Thần đã có ở merge; kiểm thử WASM dùng ca Dụng ẩn cùng vị trí với hào lộ.
- [Sổ dẫn nguồn hiệu lực ở bước biên dịch](evidence-ledger.csv) có 840 dòng. Thống kê kho: 1.863 quy tắc, 1.047 có nhãn verified, 809 diễn giải, 7 dị bản/tranh luận. Các con số không đồng nghĩa toàn bộ kho đã được thẩm định lại.

## Điều kiện production ngoài kiểm thử tại máy

- Vẫn cần kiểm tra thiết bị thật theo DESIGN.md, Preview đúng commit, CI/review và phê duyệt. Không lấy kết quả từ ứng dụng đã phát hành thay cho ứng viên này.
- Chưa kiểm thử cold start serverless, phân bố tải đa máy, mạng công cộng, tích hợp worker/giới hạn phân tán ở hạ tầng tương đương production. Bài guardrail cục bộ không thay smoke trên môi trường triển khai. Không kích hoạt lượt TTS/AI của dịch vụ đang phục vụ để thay cho một Preview chưa được phép.
- Giá trị tham chiếu từ cổ thư là lịch sử diễn giải. Không dùng như kết luận y khoa, tư vấn đầu tư hay kiểm định khả năng dự báo.

## Kết quả kiểm thử trên ứng viên `0dfc240`

| Cổng | Kết quả |
|---|---|
| Dữ liệu và Python | 1.863 quy tắc, 64 quẻ/384 hào/2 hào bổ sung, 96 câu khảo giờ đều hợp lệ; 2 ca kiểm thử định vị trích dẫn đạt. |
| Kiểm tra kiểu, build và bundle | Đạt. JS chính 249.981 byte, dưới 280.000; không có source map. |
| Hồi quy | Web 323/323, server 242/242, đối chiếu độc lập 10/10. Server chạy với `VERIFY_SIBLING_SOVANA=1` và `PYTHONUTF8=1`. |
| Playwright + Axe luồng hiện hành | 4 viewport 1440, 1280, 390, 360 px đạt, không thấy lỗi Axe nghiêm trọng, tràn ngang hay lỗi console trong bài audit. Tiêu chí vùng bấm của cụm đã sửa đi cùng audit. Luồng khảo giờ hiện tại đạt: trả lời 3 câu, bảng 12 giờ được thu gọn mặc định, và đọc phần chung mà không khóa giờ. |
| E2E cũ | Cổng tuyến/header và bundle đạt. Đi qua màn đầu rồi dừng ở tiêu đề khảo giờ cũ đã rút khỏi giao diện. Không bỏ phép thử cũ hay tuyên bố toàn bộ bộ E2E xanh; cần cập nhật các kịch bản khảo giờ/khóa giờ cũ theo hợp đồng giao diện hiện hành. |

Chín vùng bấm nhỏ đã được sửa ở lớp giao diện, không giảm ngưỡng đo để qua test. Bố cục desktop đưa trợ giúp về cạnh trường nhập nên nút Lập lá số lên khoảng 884,3 px ở 1440 × 900 (trước khi chỉnh bố cục, bản hợp nhất đo 1.004,1 px). 1280 × 800 vẫn cần cuộn ngắn; không khẳng định nút luôn nằm trên nếp gấp ở mọi kích thước. Chuyển bảng màu cũng áp dụng tức thời để không tạo khung trung gian có tỷ lệ tương phản thấp. ADB chỉ thấy thiết bị ALT-AL10, không phải thiết bị Galaxy A03s bắt buộc trong DESIGN.md; không điều khiển thiết bị khác.

### Độ trễ localhost trên `0dfc240`

| Kịch bản | Hợp lệ | P95 | Chậm nhất | Từ 1.500 ms |
|---|---:|---:|---:|---:|
| [Khởi tạo lạnh sau khi bắt đầu lắng nghe](recheck-merged-cold.csv) | 12/12 | 219,73 ms | 219,73 ms | 0 |
| [Đợt 2–24 đồng thời](recheck-merged-waves.csv) | 286/286 | 902,81 ms | 1.095,87 ms | 0 |
| [Tải duy trì, 8 đồng thời mỗi 10 giây trong 5 phút](recheck-merged-sustained.csv) | 240/240 | 360,51 ms | 500,77 ms | 0 |

Có 538/538 mẫu hợp lệ và dưới 1.500 ms trong lượt đo này. Hồ sơ là dữ liệu tổng hợp; đo từ gọi HTTP đến lúc nhận hết JSON trên cùng máy, không chạy bộ build/browser khác của nhiệm vụ cùng lúc. Ngưỡng và tải giữ nguyên so với tập lệnh hiện có. Không xoá các lần vượt ngưỡng trong lịch sử. Không tính thời gian trước lúc máy chủ lắng nghe, mạng công cộng hay cold start serverless.

**Kết luận: chưa duyệt production.** Các kiểm tra cục bộ hiện hành đã qua và đợt tải 5 phút không vượt ngưỡng. Tuy vậy cổng E2E cũ còn đỏ tại hợp đồng khảo giờ đã đổi, chưa thử thiết bị đích, chưa thử Preview đúng commit hoặc tải trên hạ tầng đại diện. Alias Vercel production tra cứu read-only vẫn trỏ đến cùng deployment CLI, không dùng để xác nhận ứng viên.
