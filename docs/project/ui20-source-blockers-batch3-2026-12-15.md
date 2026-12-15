# UI-20 · chặn nguồn hạn và tiền đề Bát Tự, lô 3

Trạng thái: chưa hoàn tất UI-20. Các thông tin ngày giờ dưới đây là fixture tổng hợp, không phải hồ sơ người thật. Không chép văn xuôi sách.

## III 3.2.16–18: đối chiếu vùng lân cận

Đã tìm trong bảy PDF local `E:/tuvi-master/knowledge/vn-namphai-reference/raw/TanBien_00.pdf` đến `TanBien_06.pdf`. Chỉ mục tìm chữ định vị hai đầu tại `TanBien_06.pdf`, trang PDF **35/53**, folio hiển thị **259**; dựng ảnh và xem trực tiếp trang PDF **34–36**, folio 258–260. Trên ảnh trang 35, `3.2.15` được theo ngay bởi `3.2.19`, rồi `3.2.20`; trang 34 có các mục trước, trang 36 tiếp tục các mục sau. Text layer được dùng để tìm vùng và đối chiếu số, không phải bằng chứng độc lập với ảnh render.

Điều quan trọng: ba trang kiểm có **0 ảnh nhúng**, có font và lớp chữ chọn được; ảnh render cho thấy bản chữ dàn lại, không phải ảnh chụp trang in 1956. Chưa có bản scan gốc hoặc chỉ mục ảnh độc lập tương ứng trong vị trí nguồn đã kiểm. Do đó nhìn thấy khoảng nhảy trong bản PDF số hóa, **không chứng minh** bản in 1956 thiếu ba mục hoặc xác định được nội dung của chúng. Ba hàng III `3.2.16–18` vẫn `blocked_source_missing`; bước tiếp theo là đối chiếu scan in 1956 độc lập. Phần III là luận hạn, không đưa các mục này vào luận lá số gốc.

## Bát Tự: câu hỏi nghề và cách cục

Câu hỏi cần một phát biểu Bát Tự có nguồn độc lập về cùng khía cạnh công việc mà Tử Vi đang nêu, rồi mới so sánh cùng câu hỏi. Tử Bình Chân Thuyên `98–108` trước hết đặt dụng thần theo nguyệt lệnh, phối bốn trụ, phân vai thuận/nghịch; điều kiện Quan cách tại dòng 108 còn yêu cầu xét Tài/Ấn và hình, xung, phá, hại. Đoạn này không đủ để biến tên hai thập thần thành nghề cụ thể hoặc tự động kết luận hai hệ đồng thuận. Chưa xác minh được toàn bộ phương pháp và mối liên hệ của một kết luận cách cục với cùng câu hỏi nghề; không triển khai kết luận mới.

| Trường / đường đi | Chứng minh được | Còn thiếu cho kết luận theo nguồn |
| --- | --- | --- |
| `pillars[].stemVi`, `branchVi`, `tenGodStemVi`; tháng `hiddenStems` | Các can chi, nhãn thập thần và tàng can theo payload. `api/_lib/bundle.ts:267–282` giữ thứ tự của engine; kiểm 12 chi ở lô trước. | Nhãn hoặc tàng can đầu không chứng minh tự nó là dụng thần nguyệt lệnh được chọn theo Tử Bình Chân Thuyên; cần luật chọn khi có nhiều tàng can, thấu can, các ngoại lệ và fixture được đối chiếu nguồn. |
| `phuUcDungThan.method`, `dungThanSynthesis.priorityMode`, `dungThanElementVi` | Kết quả phần tử và ưu tiên theo các phương pháp mà engine đặt tên; API chuyển tiếp ở `bundle.ts:312–315`. Rust `sovana-east/src/bazi.rs:1316–1418` khởi đầu từ Phù Ức và xét Điều Hầu/tổng cách. | Không phải bằng chứng rằng engine đã chọn Quan cách theo phương pháp nguyệt lệnh của nguồn; chữ `CONVERGENT` ở đây là nội bộ giữa Điều Hầu và Phù Ức, không phải Tử Vi–Bát Tự đồng thuận. |
| `interactions.branchInteractions` và `stemInteractions` | Loại và vị trí các tương tác engine phát hiện; `bazi.rs:451–462,624–685` có nhánh phát hiện hình/xung/phá/hại ở chi. | Danh sách rỗng không chứng minh không có phá cách: khi thiếu interaction catalog, engine trả mảng rỗng. Cần xác minh phiên bản binary, catalog, đầy đủ mọi can/chi và cách tác động lên dụng thần theo đúng phương pháp; không kết luận chỉ từ `summaryTags`. |
| `strengthClass`, `strengthBreakdown` | Phân loại sức thân theo engine và dữ kiện phụ trợ. | Không thay thế phép chọn dụng thần/cách cục nguồn, không đủ chứng minh điều kiện thành bại. |
| `effectiveShichenBranch` / giờ | Cho biết có giờ hiệu lực đối với nhánh UI; thiếu giờ thì lùi. | Không sử dụng trụ giờ placeholder để xác lập cách cục bốn trụ. |

**Phản ví dụ tính thật:** hồ sơ tổng hợp nam 04/06/1994 04:00 Hà Nội, endpoint nguyên vẹn: ngày Tân Dậu; tháng Kỷ Tỵ, can Kỷ mang nhãn Thiên Ấn, tàng can chính Bính mang nhãn Chính Quan. Payload còn báo `TAM_HINH` và `LUC_HAI` giữa tháng Tỵ và giờ Dần; đồng thời có tương tác khác. `phuUcDungThan.method=PHU_UC` và tổng hợp chọn Thủy, không phải chứng nhận Quan cách theo nguồn. Không khẳng định riêng các tương tác này đủ phá cách theo sách: ánh xạ tác động còn thiếu. Phản ví dụ bác bỏ việc lấy sự xuất hiện Quan và Ấn làm bằng chứng tự động; UI chỉ đưa quan sát có giới hạn và nói chưa đủ kết luận. Test thay đổi giờ/căn cứ Tử Vi độc lập, kiểm chặn, còn cần fixture đủ toàn bộ tiền đề và phép thử bất đồng cùng câu hỏi sau khi có phương pháp được chứng minh.

## Rà điều kiện II.8 / II.14

Đã xét lại 10 locator dưới đây theo nguồn, ngoài `14.13` được ưu tiên; mỗi hàng chỉ phản ánh nhánh ghi, không chứng nhận trọn mục:

| II, dòng | Điều kiện đã xem | Xử lý và giới hạn |
| --- | --- | --- |
| `8.3`, 9861–9875 | Thiên Đồng đơn thủ Tỵ/Hợi và nhánh Mão | Thêm riêng Tỵ/Hợi về tính lưu động; không áp cho Mão. |
| `8.8`, 10012–10044 | Thái Âm đơn thủ theo chi; cuối mục có nhánh tự mâu thuẫn | Chưa thêm; cần đối chiếu dị bản và tách chi. |
| `8.12`, 10132–10161 | Thiên Lương đơn thủ Sửu/Mùi và các cặp | Chưa thêm; nghề y/sư phạm không phải dự báo nghề của cá nhân. |
| `8.16`, 10293–10299 | Khôi, Việt; nhánh nhiều sao sáng | Chưa thêm; ngưỡng và quan hệ hội hợp chưa được xác lập. |
| `8.21`, 10322–10335 | Khốc, Hư; biến thể sáng/tối | Chưa thêm; chưa chuẩn hóa nhóm sáng/tối và quan hệ. |
| `8.29`, 10371–10373 | Thất Sát Dần/Thân và Quyền đồng cung | Chưa thêm; cần xác minh biểu diễn Hóa Quyền trực tiếp và ý nghĩa không hứa chức vụ. |
| `14.3`, 13230–13259 | Thiên Đồng đơn thủ Mão; các nhánh chi và đồng cung | Chưa thêm; cần giữ đúng từng biến thể và không đưa kết cục bảo đảm. |
| `14.8`, 13370–13399 | Thái Âm đơn thủ và các cặp theo chi | Chưa thêm; tránh suy thuộc tính người phối ngẫu. |
| `14.28`, 13649–13651; II `3.35` 1964 | Quang, Quý; đối chiếu tên đầy đủ | Thêm góc nhìn tình nghĩa khi cả Ân Quang và Thiên Quý trực tiếp cùng cung. Điều kiện cùng cư là giới hạn bảo thủ UI, nguồn mục này không ghi rõ quan hệ. |
| `14.32`, 13676–13680 | Đẩu Quân với nhóm nhiều sao sáng/tối | Chưa thêm; chưa có định nghĩa nguồn cho số lượng và quan hệ nhóm. |

Thêm nhánh `14.13` dòng 13522–13526 cho Thất Sát **đơn thủ Dần/Thân**, nói rõ đây là nhận định nguồn về thời điểm và tính cách chứ không kết luận cá nhân. Không áp câu đó cho Tý/Ngọ, Thìn/Tuất, Sửu/Mùi hoặc Liêm đồng cung. Nguồn không yêu cầu gán nhãn Đắc cho nhánh này. Cả ba nhánh mới chỉ xét sao trực tiếp, lùi khi thiếu giờ hay không phải Nam Phái; chặn thêm Tuần/Triệt/Kình/Kỵ là giới hạn UI, không gán thêm điều kiện cho sách.

## Kiểm thử

- Candidate mã `f0938ff`, build tại worktree riêng [4194](http://127.0.0.1:4194/vi/east); thư mục biên dịch API riêng để không ghi cache preview khác. Chromium khóa mọi origin trừ candidate loopback.
- Browser **22/22 lượt** ở hai viewport: **4/4 lượt payload endpoint nguyên vẹn** (Thất Sát Dần và phản ví dụ Bát Tự); **18/18 lượt payload điều khiển**, gồm ba nhánh dương tính và sai chi, sao mượn, thiếu bạn sao, thiếu giờ. Hai nhánh `8.3` và `14.28` chưa có ca tính thật, không ghi thành chứng cứ tính thật.
- Unit tập trung **17/17** gồm 14 test điều kiện nhánh và 3 test Bát Tự; ma trận **2/2**; build và kiểm bundle đạt. L2 UI đạt trên cùng mã ứng viên: dữ liệu biên dịch, UI mục tiêu và liên quan, TypeScript; hồ sơ tracker/tài liệu được cập nhật trong lúc runner chạy.
- Trong 102 locator II.8/14: **2 cấu trúc, 17 có đối chứng browser, 38 có mã một phần, 45 đã rà một điều kiện nhưng chưa xác minh tích hợp**. Browser ở đây bao gồm cả điều khiển; không phải thẩm định toàn mục. Hàng đợi toàn nguồn: 40 cấu trúc, 871 còn rà/xác minh, 59 có một lát cắt nhưng còn phần dư, 3 thiếu nguồn. Baseline tĩnh được giữ nguyên.
- Chưa so sánh được một kết luận nghề độc lập Bát Tự cùng câu hỏi; chưa tìm được scan gốc. UI-20 vẫn `todo`; không suy phạm vi bao phủ từ thống kê trích dẫn tĩnh.

Dashboard loopback `4383` được chạy lại bằng launcher của worktree và kiểm riêng sau cập nhật: HTTP 200, có `T-TANBIEN-05`. Một lượt snapshot trước đó vượt timeout 15 giây; hai lượt kế tiếp trả 200, lần đầu 18,63 giây rồi 0,27 giây. Không coi đây là bằng chứng hoạt động bền qua đăng xuất hay khởi động lại.

Cập nhật buổi sáng: ca tổng hợp 15/01/1995 08:00 Hà Nội có Ân Quang và Thiên Quý trực tiếp tại Phu Thê Mùi; browser 2/2 viewport xác nhận nguồn II 14.28 với payload endpoint không sửa và chặn origin ngoài loopback. Nhánh Thiên Đồng Tỵ/Hợi vẫn chưa có ca thật trong lượt tìm này. Phần kiểm thử và số browser lô trước ở trên giữ nguyên theo thời điểm ghi.
