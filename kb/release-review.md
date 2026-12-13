# Kiểm tra trước phát hành 14/12/2026

Chưa đủ căn cứ duyệt phát hành. Không deploy. Kết quả dưới đây là phép đo cục bộ, không có người tham gia.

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
