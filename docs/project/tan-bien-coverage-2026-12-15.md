# Tân Biên · lô phạm vi đầu tiên

Trạng thái: **chưa hoàn tất**. Kho nguồn độc lập được kiểm kê ở commit gốc `1b57ae7`; [ma trận vị trí](tan-bien-locator-status-2026-12-15.csv) và [bảng liên kết trích dẫn](tan-bien-citation-locators-2026-12-15.csv) không chứa văn xuôi sách. Khóa vị trí là phần, số mục in và dòng bắt đầu, để phân biệt số mục bị in trùng. Trạng thái trích dẫn là ảnh chụp tĩnh tại `1b57ae7`, không phải báo cáo bao phủ runtime tại commit hiện tại.

| Tầng bằng chứng | Số lượng và giới hạn |
| --- | --- |
| Vị trí tĩnh | 970 dòng tiêu đề; 254 có tham chiếu, 716 không có tham chiếu; 485/485 trích dẫn được báo cáo là định vị được. Một mục có thể xuất hiện trên nhiều bề mặt. |
| Rà ngữ nghĩa trong lô này | Ba mục II 3.26, 8.19, 14.22 chỉ rà phần liên quan Hóa Kỵ; không chứng nhận toàn bộ mục, cả sách, hoặc tất cả câu luận có sẵn. |
| Runtime trong lô này | Từ điển: hai nhánh có điều kiện, được thử với payload tổng hợp. Đây là kiểm tra vị trí và trình bày, không kiểm chứng dự đoán hay thống kê người thật. |

**Nguồn:** `knowledge/vn-namphai-reference/markdown/vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md`, SHA-256 `5125326af22f6fb9660f41ef3ba53a47dd5eb5ef1d553942acfef2e117fedcb8`, đo lại khớp. Báo cáo kiểm kê ghi manifest không khớp phiên bản tệp, còn sai số OCR và chưa đối chiếu bản in. Không dùng kho bị loại trừ. Số 970/254/716/485 là phạm vi của kiểm kê gốc, không cộng các thay đổi sau vào tử số cũ.

Phần I là **lập lá số** (gồm khởi hạn), không suy rằng chưa trích dẫn đồng nghĩa engine thiếu tính năng. Phần II là **luận lá số gốc**. Phần III chương 1–4 thuộc **vận hạn**; chương 5–6 ghi riêng là phạm vi vận hạn/khác, không tự chuyển thành luận lá số gốc. Ma trận lưu nhãn phạm vi cùng số phần/chương để tiếp tục rà theo đúng ngữ cảnh.

**Thiếu nguồn:** phần III, chương 3, mục `3.2.16`, `3.2.17`, `3.2.18` không có văn bản trong bản nguồn này; ba hàng `missing_source_text` không được tính vào 970 tiêu đề. Các đoạn kề `3.2.15` và `3.2.19` cùng mục cha `3.2` cần giữ điểm chặn; tên sao tương ứng chỉ là suy đoán theo thứ tự, không phải nội dung đã khôi phục. Không suy rằng có hay không có nội dung trong bản in khác.

**Lát cắt thực hiện:** mục II 8.19 và đối chiếu II 3.26 cho biến thể Quan Lộc tại Sửu/Mùi khi Hóa Kỵ và cả Thái Dương, Thái Âm cùng ở cung; II 14.22 cho Phu Thê có Hóa Kỵ tại cung. Chỉ xét sao đặt trực tiếp hoặc Hóa Kỵ gắn với sao tại cung, không dùng sao mượn làm điều kiện đồng cung, không áp khi chưa rõ giờ hay ở phái khác. Phần Quan Lộc chung không đủ điều kiện tổ hợp được bỏ qua; không coi một yếu tố là kết luận toàn bộ lá số.

**Kế hoạch các lô tiếp:** (1) hoàn thiện chương II.8 và II.14 theo từng sao và tổ hợp; (2) II.3 đối chiếu đặc tính với từng cung, tránh áp điều kiện tổng quát thay ngữ cảnh; (3) các chương cung khác II.5–7, II.9–13 và II.15 theo từng cung; (4) các chương phương pháp và phụ luận còn lại ở phần II theo nhóm nhỏ; (5) phần I so sánh dữ kiện lập số với engine ở lô được phân quyền riêng; (6) phần III xét vận hạn theo từng chương, giữ nguyên ba mục thiếu là blocked. Mỗi lô cần ghi nguồn, điều kiện, ngoại lệ, sao cư/mượn và test runtime riêng; không đánh dấu toàn bộ hoàn tất chỉ vì có locator.

Commit mã `21b0d8f`; kiểm thử bổ sung `2437b6b`. Hai tệp unit đạt 26/26; Chromium đạt 20/20 ca payload tổng hợp ở 1440 và 390, gồm đủ hai cung, thiếu điều kiện, mượn đối cung và chưa rõ giờ. L1/L2 UI, build, kiểm tra bảo mật bundle và audit bốn viewport đạt; audit ghi 0 Axe critical/serious, 0 tràn ngang. Không chạy `test:guardrails`. Candidate build riêng [4187](http://127.0.0.1:4187/vi/east); candidate trước [4186](http://127.0.0.1:4186/vi/east) giữ nguyên.
