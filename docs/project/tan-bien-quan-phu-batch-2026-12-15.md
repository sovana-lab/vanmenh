# Tân Biên II.8 / II.14 · lô câu có điều kiện

Trạng thái: **còn mở**. [Danh mục 102 locator](tan-bien-chapter-8-14-2026-12-15.csv) giữ 47 dòng tiêu đề của chương Quan Lộc và 55 dòng của chương Phu Thê, bao gồm dòng tiêu đề chương. Khóa gồm phần, số mục in và dòng nguồn; hai số in trùng `8.14` và `14.14` được giữ riêng. Không chứa văn xuôi sách. Đây là mẫu số locator, không phải số mệnh đề, số điều kiện đã rà, hay số trường hợp runtime.

Trong lô này, **4 locator có một câu điều kiện được rà và được thêm vào từ điển**; các câu khác trong cùng mục và 98 locator còn lại không được xem là hoàn tất. Các cột trích dẫn tĩnh giữ nguyên mốc `1b57ae7`; các cột lần rà trước và lô này tách riêng, không suy ra runtime từ sự có mặt của citation. [Ma trận toàn nguồn](tan-bien-locator-status-2026-12-15.csv) ghi cùng trạng thái theo từng locator.

| Nguồn, phần II | Điều kiện runtime được chọn | Phạm vi diễn giải |
| --- | --- | --- |
| `8.15`, dòng 10289–10292 | Văn Xương **và** Văn Khúc cùng tọa tại Quan Lộc | Phương diện văn chương trong đường nghề. |
| `14.16`, dòng 13592–13597 | Văn Xương **và** Văn Khúc cùng tọa tại Phu Thê | Học thức của người bạn đời và hòa hợp; không khẳng định kết quả. |
| `8.22`, dòng 10337–10342 | Thiên Mã tọa thủ Quan Lộc | Nguồn liên hệ công việc với di chuyển. |
| `14.24`, dòng 13631–13634 | Thiên Mã tọa thủ Phu Thê | Nguồn liên hệ việc gặp gỡ với nơi xa; không xác định địa điểm hay thời điểm. |

Với Xương–Khúc, việc yêu cầu cả hai sao cùng tọa là giới hạn bảo thủ của ứng dụng; không khẳng định nguồn loại trừ mọi cách đọc khác. Chỉ xét phụ tinh trực tiếp tại cung; không lấy sao mượn làm đồng cung. Nếu chưa rõ giờ, khác phái, có Tuần/Triệt, Kình Dương hoặc Hóa Kỵ tại cung, nhánh mới lùi lại; đây là chặn bảo thủ, không phải điều kiện được thêm vào sách. Không thêm kết luận giới tính, hôn nhân hay nghề nghiệp chắc chắn.

## Đối chiếu Bát Tự cho tình cảm

**Chưa đủ căn cứ để nối hai hệ cùng câu hỏi.** Tử Bình Chân Thuyên, `zh_bazi_zi_ping_zhen_quan.md:294–298`, yêu cầu xem cung phối ngẫu ở chi ngày trong quan hệ với dụng thần lấy theo nguyệt lệnh, sự phối hợp của toàn cục, tài tinh trên thiên can và các tác động như hình/xung. Chỉ biết trụ ngày, thập thần hoặc nhãn `strengthClass` không chứng minh cách cục thành/bại và sự phù hợp theo phương pháp của đoạn này. Chưa có ánh xạ đã thẩm định từ các trường `phuUcDungThan`, `dungThanSynthesis` và `interactions` của payload sang toàn bộ tiền đề đó, cũng chưa có căn cứ cho kết luận cụ thể về học thức, hòa hợp hay nơi gặp theo các câu Tử Vi mới.

Quy tắc `VM-BZ-140` là một ứng viên đã loại khỏi nhánh so sánh: điều kiện trong kho chỉ gồm cân bằng và có Chính Ấn, còn nguồn `zh_bazi_di_tian_sui_chan_wei.md:87` là một ví dụ lá số cụ thể bàn về thân–ấn và công danh; đoạn được dẫn không xác lập lời luận hôn nhân tổng quát của quy tắc. Không tự sửa engine hoặc thay nguồn. Việc cần làm là xác minh điều kiện và vị trí theo một phương pháp cùng câu hỏi trước khi dựng đối chiếu; không tự chấm đồng thuận.

## Runtime và kiểm thử

- [Candidate 4189](http://127.0.0.1:4189/vi/east) được dựng riêng từ commit kết hợp `6082f5e`, bao gồm sửa provenance; 2/2 lượt Chromium desktop/mobile qua endpoint nguyên vẹn mở disclosure của bài đọc, thấy diễn giải và nguồn không định dạng thành trích dẫn.
- [Candidate 4191](http://127.0.0.1:4191/vi/east) được dựng riêng từ mã `9bb2cbf`, gồm lô II.8/14 và sửa tương phản. Browser kiểm 18/18 lượt, gồm 4 lượt dùng hai hồ sơ tổng hợp với payload endpoint nguyên vẹn: Thiên Mã trực tiếp ở Quan Lộc Tỵ và Phu Thê Tỵ, mỗi hồ sơ tại desktop/mobile. 14 lượt còn lại dùng payload được kiểm soát cho cặp Xương–Khúc và đối chứng thiếu/nhầm cung/mượn/chưa rõ giờ.
- Test unit liên quan 49/49; L1/L2 UI, typecheck, build và kiểm tra bảo mật bundle đạt. Axe tại từ điển mở và kiểm tra tràn đạt 8/8 tổ hợp bốn viewport và hai theme, không có vi phạm critical/serious trong phạm vi này. Bộ lọc từ điển trước đó có lỗi tương phản tái hiện ở `6082f5e`; đã sửa trên `9bb2cbf`. Không chạy `test:guardrails`, không dùng endpoint runtime bên ngoài.

**Còn lại:** 98 locator ngoài bốn câu đang chọn, mọi biến thể khác trong bốn locator, đối chứng Xương–Khúc bằng lá số tính thật và đối chiếu Bát Tự độc lập cùng câu hỏi. Các mục III `3.2.16–18` thiếu văn bản vẫn bị chặn; lô này không làm thay đổi trạng thái đó. UI-20 và độ phủ Tân Biên vẫn chưa hoàn tất.
