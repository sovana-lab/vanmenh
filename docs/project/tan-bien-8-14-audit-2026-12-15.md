# II.8 Quan Lộc / II.14 Phu Thê · kiểm kê theo điều kiện

Trạng thái: **chưa hoàn tất**. Đã đọc hai chương của bản nguồn có SHA-256 `5125326af22f6fb9660f41ef3ba53a47dd5eb5ef1d553942acfef2e117fedcb8`. [Ma trận 102 locator](tan-bien-8-14-coverage-queue-2026-12-15.csv) gồm 47 dòng II.8 và 55 dòng II.14; dòng chương riêng và hai số in trùng `8.14`, `14.14` đều có khóa kèm dòng. Không có locator thiếu văn bản trong hai chương này. Mỗi trong 100 mục nội dung ghi **một điều kiện hoặc nhóm điều kiện đã xem**, loại kết luận của nguồn và điểm còn vướng; không phải thẩm định đầy đủ từng mệnh đề trong mục.

| Trạng thái locator | Số | Giới hạn |
| --- | ---: | --- |
| Dòng cấu trúc | 2 | Chỉ dẫn chương, không tính là lời luận đã chạy. |
| Có đối chứng browser | 14 | Một nhánh tại locator; cột bằng chứng phân biệt payload tính thật và payload điều khiển. |
| Có mã tích hợp một phần | 38 | Có nhánh mã được định danh, chưa chứng minh mọi điều kiện hoặc đường hiển thị; một số chỉ qua đường bàn/cung. |
| Đã rà điều kiện, chưa xác minh tích hợp | 48 | Chưa kết luận có hay không có mã khác; xem cột điều kiện và cản trở. |

Trong bảng, `source_role` phân biệt lời dẫn chương với nhận định nguồn về lá số gốc. Cột `source_outcome_category` chỉ phân loại loại nhận định, không chép lời sách hoặc biến dự báo thành sự thật. Hồ sơ thử tổng hợp và kết quả browser ghi riêng bên dưới, không phải ví dụ trong nguồn. Các biến thể, giới tính, quan hệ hội/xung chiếu, độ sáng, sao mượn và câu khác vẫn phải đối chiếu riêng. Những chỗ văn bản mâu thuẫn hoặc có thể sai phiên âm được ghi tại từng hàng, gồm II `8.1`, `8.5`, `8.8`, `14.1`, `14.12`.

## Bốn câu bổ sung

| Locator II | Điều kiện triển khai bảo thủ | Nội dung được đặt cạnh nguồn |
| --- | --- | --- |
| `8.18`, dòng 10305–10308 | Lộc Tồn trực tiếp tại Quan Lộc | Phương diện tổ chức trong công việc. |
| `8.39`, dòng 10426–10431 | Bạch Hổ và Tấu Thư trực tiếp đồng cung Quan Lộc | Văn chương và học ngoại ngữ; không bảo đảm năng lực. Tên viết tắt đối chiếu mục II `3.28` và `3.68`. |
| `14.23`, dòng 13627–13630 | Lộc Tồn trực tiếp tại Phu Thê | Nguồn xét thời điểm kết hôn khi bàn hòa hợp, không ấn định tuổi. |
| `14.26`, dòng 13639–13642 | Phục Binh trực tiếp tại Phu Thê | Nguồn xét việc quen biết trước khi kết hôn, không xác nhận lịch sử người đọc. |

Không tính sao mượn là sao tọa thủ. Lô này bỏ nhánh khi thiếu giờ, khác phái, có Tuần/Triệt, Kình Dương hay Hóa Kỵ trực tiếp; các chặn này là lựa chọn bảo thủ của UI, không gán thêm điều kiện cho sách. `8.17` đã có nhánh Tả–Hữu trong `shared/auxiliaryRules.ts` nên không thêm bản trùng.

**Thất Sát Đắc tại Phu Thê:** II `14.13` nêu đơn thủ ở Dần/Thân, Tý/Ngọ hoặc Thìn/Tuất, và một nhánh riêng khi Liêm đồng cung; không có câu đơn thủ Sửu/Mùi. Ứng dụng đã có lát cắt Liêm–Sát tại Sửu/Mùi dựa vào II `14.2`, nên không dựng câu trùng hoặc gán nó là nhánh đơn thủ. Endpoint nguyên vẹn và browser xác nhận trường hợp Liêm–Sát tại Phu Thê Sửu trên hai viewport; đối chứng Sát mượn không nhận nguồn `14.2`. Trường hợp Thất Sát Miếu tại Quan Lộc Tý cũng được kiểm qua endpoint nguyên vẹn ở hai viewport.

**Xương–Khúc lô trước:** tìm chậm, không vượt một yêu cầu/giây. Đã tìm và kiểm trực tiếp cặp sao cùng cư ở Quan Lộc Sửu (hồ sơ tổng hợp 15/06/1995 18:00) và Phu Thê Mùi (15/12/1994 06:00), Hà Nội, hai viewport; trường hợp Quan Lộc không có chính tinh vẫn chỉ dùng hai phụ tinh trực tiếp, không nhận sao mượn là đồng cung. Bạch Hổ–Tấu Thư được kiểm thật tại Quan Lộc Thìn (15/03/1992 06:00) sau khi xác định năm có thể đồng cung; hai nhánh Lộc Tồn và Phục Binh cũng có hồ sơ tổng hợp tính thật. Các giá trị này là fixture, không phải thông tin cá nhân.

## Hàng đợi và Bát Tự

[Hàng đợi toàn nguồn theo phần/chương](tan-bien-chapter-backlog-2026-12-15.csv) có 973 dòng: 40 cấu trúc, 874 cần tiếp tục rà hoặc xác minh runtime, 56 có lát cắt đã biết nhưng còn phần dư, 3 thiếu nguồn bị chặn. `review_remaining` không khẳng định chưa có mã ở nơi khác. Ba dòng bị chặn là III `3.2.16–18`. [Ma trận gốc](tan-bien-locator-status-2026-12-15.csv) thêm cột lô mới nhưng giữ nguyên trường kiểm kê tĩnh `1b57ae7`; kiểm tra máy xác nhận phân bố cũ không đổi. [Script tạo lại](refresh-tan-bien-coverage-2026-12-15.py) và test tính đầy đủ không chứa nguyên văn sách.

- **Nghề nghiệp:** Tử Bình Chân Thuyên `98–108` cần xác lập dụng thần nguyệt lệnh, đúng vai trò Quan–Ấn, phối cả bốn trụ và điều kiện phá cách. Các trường tàng can/thập thần chỉ chứng minh sự hiện diện; chưa có ánh xạ và fixture chứng minh chọn cách cục, tác động hình/xung/phá/hại và từng tiền đề theo cùng phương pháp. `careerSourceComparison` chỉ nêu quan sát có giới hạn; test mới kiểm không kết luận khi thiếu căn cứ hoặc thiếu giờ. Còn cần test thay đổi độc lập từng hệ, chứng minh trường hợp đủ điều kiện nguồn và trường hợp bất đồng cùng câu hỏi.
- **Tình cảm:** Tử Bình Chân Thuyên `294–298` yêu cầu xét chi ngày/cung phối ngẫu trong quan hệ với dụng thần nguyệt lệnh, toàn cục, tài tinh trên can và hình/xung; `strengthClass` hay một nhãn thập thần không đủ. `VM-BZ-140` dẫn `zh_bazi_di_tian_sui_chan_wei.md:87`, một ví dụ thân–ấn/công danh không xác lập luận hôn nhân tổng quát. Test mới thay các nhãn Bát Tự và xác nhận thẻ tình cảm có nguồn không tự đổi hoặc sinh kết luận hội tụ. Còn cần ánh xạ được kiểm chứng cho từng tiền đề, một fixture đủ điều kiện, đối chứng thiếu/không liên quan và bất đồng thật cùng câu hỏi.

## Kiểm thử và bàn giao

- Mã ứng viên `4a8cced`, build riêng [4193](http://127.0.0.1:4193/vi/east). Cổng 4192 đã có tiến trình khác nên được giữ nguyên; 4184 và 4191 không bị đổi.
- Chromium **32/32 lượt**, trong đó **16/16 lượt dùng payload endpoint nguyên vẹn** và 16 lượt payload điều khiển, bao gồm thiếu sao, sao mượn, nhầm cung và thiếu giờ. Mỗi hồ sơ ở 1440/390; chỉ cho origin loopback của candidate.
- Bốn tệp unit **45/45**, gồm hai test chặn Bát Tự; kiểm tra ma trận **2/2**. L1/L2 UI, build và kiểm tra bảo mật bundle đạt. Axe/overflow tại từ điển **8/8** tổ hợp bốn viewport và hai theme, không critical/serious trong phạm vi thử. Không chạy `test:guardrails`, không Astra, không push/deploy.
- Dashboard [4383](http://127.0.0.1:4383/) đọc worktree. UI-20 vẫn `todo`; cả hai chương và nguồn Tân Biên chưa phủ hết.
