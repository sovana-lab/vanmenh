# Bàn giao cho một phiên audit độc lập

Mở repo `E:\tuvi-master\vanmenh` trên nhánh `codex/reading-release`, lấy HEAD và kiểm cây làm việc trước. Chỉ audit và báo phát hiện. Không sửa, không push, không deploy, không tự bắt đầu phiên phụ.

1. Đọc [bằng chứng của ứng viên `8433e5e`](preaudit-local-2026-12-14.md), [trạng thái](STATUS.md) và [checks](CHECKS.csv). Các commit sau ứng viên chỉ ghi hồ sơ. Giữ kết luận trên đúng SHA; bằng chứng của commit trước không thay các cổng của ứng viên sau.
2. Điểm cần soi kỹ nhất: [CORE-02](core-02-hidden-line-boundary-2026-12-14.md). Kiểm đường đi của dữ liệu từ nguồn Dụng Thần → hào lộ/Phục/Nhật Nguyệt, đối chiếu diff Rust `dcfdcfb..8c261b4` và WASM vendored. Phi cùng ô không được kích hoạt chẩn đoán của Phục. Hai lỗi golden Rust đã có ở baseline với cùng digest; biệt lập chúng, không cập nhật golden chỉ để có trạng thái xanh.
3. Lấy mẫu nhỏ [KB-01](kb-01-source-review-2026-12-14.md), [KB-02](kb-02-context-review-2026-12-14.md) và [KB-05](kb-05-variants-2026-12-14.md): điều kiện nguồn, ngoại lệ, và nhận diện bảy dị bản. Chỉ mở dòng nguồn liên quan; không đồng nhất 50 mục đã rà với toàn bộ kho.
4. Kiểm [MuMu](ui-12-mumu-android-2026-12-14.md), E2E mặc định, và tải loopback. Ưu tiên tái chạy ca chẩn đoán mục tiêu nếu cần, ví dụ `pnpm exec vitest run --config vitest.server.config.ts tests/server/liuyao-hidden-dung-than.test.ts`; chỉ chạy lại toàn bộ batch khi thiếu bằng chứng hoặc thấy lỗi. Không coi MuMu là Galaxy A03s, localhost là hạ tầng production, hay audit này là CI/phê duyệt.

Trả về một báo cáo ưu tiên: lỗi có thể tái hiện trước (mức độ, file/dòng, fixture), rồi khuyến nghị ứng viên local và các điều kiện production còn thiếu. Nếu không tìm thấy lỗi mới, nói đã kiểm những gì và những gì chưa kiểm.
