# QA-08 · Đối chứng lời luận và phản biện Astra

GPT-6.3 Astra (một lần, medium, chỉ đọc) đã review ứng viên bcf266c5aa3dfba7a82bb3a127a4fd193f6217ce: FIX FIRST. Phát hiện một lỗi ghi nhãn: khi Thiên Tướng mượn đối cung, từ điển lấy Kình Dương tại cung nhận để hiện “Cùng cung”, khiến người đọc tưởng hai sao thực sự tọa cùng nhau. Astra không thấy áp chéo phái/chủ đề trong lát cắt đã rà. Không chạy audit lại hoặc giao model sửa.

Phản hồi: tái hiện bằng test đỏ với Kình Dương tại cung nhận; chỉ trả và hiện “Cùng cung” khi sao đang tra thật sự tọa thủ. Fixture đối chứng giữ Đẩu Quân cùng cung ở vị trí tọa thủ. Không phải kết luận mới về tác dụng sao. Ref kiểm thử quyết định là commit bản sửa, không tự ghi rằng Astra đã review lần hai.

Đối chứng trên trình duyệt: cùng lá số 24/01/1995 08:00 đọc nghề và tình cảm khác căn cứ; Thiên Tướng Đắc Sửu vs Hợi cho lời nghề khác; cùng Liêm–Sát Sửu ở Phu Thê vs Quan Lộc dẫn hai mục khác. Các ca missing/borrowed/phái khác/Kình/Kỵ không áp nhánh luận ngắn. Đây là kiểm thử local, chưa dùng với người dùng thật và không kiểm định dự báo. Bát Tự chưa hợp nhất với Tử Vi; UI-20 dành riêng để làm lớp đối chiếu.
