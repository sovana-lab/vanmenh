# CORE-04: Điều tra hai golden Rust của Sovana

## Kết luận

Trên chuỗi cha liên tiếp `b5c4c4a → 05a5193 → 50b218d → dcfdcfb → 8c261b4`, **cả hai suite đỏ lần đầu tại `05a5193` do đổi văn bản**. Sau đó `50b218d` làm Suite 1 lệch thêm **dữ liệu, kết quả suy luận và điểm số**. Suite 3 vẫn chỉ lệch văn bản. Hai suite không đổi thêm ở `dcfdcfb` hay bản sửa CORE-02 `8c261b4`. Phân loại sự khác biệt, không phán định kỳ vọng golden mới.

| Sovana | Suite 1: lỗi đầu tiên | Suite 3: lỗi đầu tiên | Lockstep gốc |
| --- | --- | --- | --- |
| `b5c4c4a` | Không | Không | 5 đạt / 0 lỗi |
| `05a5193` | `ps_agg` | `v2_score_agg` | 3 đạt / 2 lỗi |
| `50b218d` | `dag_agg` | `v2_score_agg` | 3 đạt / 2 lỗi |
| `dcfdcfb` | `dag_agg` | `v2_score_agg` | 3 đạt / 2 lỗi |
| `8c261b4` | `dag_agg` | `v2_score_agg` | 4 đạt / 2 lỗi, gồm ca CORE-02 đạt |

## Đối chiếu từng trường

- **`b5c4c4a → 05a5193`, văn bản:** `build_palace_short_summary` trong `sovana-solver/src/scoring.rs` thay câu về Triệt án ngữ, bỏ giả định «trước tuổi 30». Suite 1 đổi ở **992/1.200** vector và chỉ đổi `score.namPhai[*].summaryVi` và `score.toanThu[*].summaryVi` (**1.984** giá trị ở mỗi hệ); lá số, DAG, khảo giờ và mọi trường điểm số giữ nguyên. Suite 3 chỉ đổi `score[*].summaryVi` ở **100/120** vector, **200** giá trị; điểm, bậc, DAG và ba assertion AST vẫn khớp.
- **`05a5193 → 50b218d`, dữ liệu:** `specs/axioms/nam-phai.json` đổi Thiên Phủ ở Sửu `Miếu → Bình` (**124** vector) và Mùi `Miếu → Đắc` (**75** vector). Trên **199/1.200** vector, `chart.ziweiNamPhai.palaces[*].majorStars[*].brightness` và `chart.empiricalForks.brightnessDiffCount` đổi. Không thay đổi trường lá số nào khác.
- **Cùng commit, suy luận:** DAG đổi ở **20/1.200** vector. Ghép theo ID cho thấy mất `NP-002` (20), `CR-001` (10), `NP-021` (4), `NP-022` (2) và tổng cộng 10 bản ghi xung đột. Không thêm ID hoặc sửa trường của bản ghi còn lại. Các dòng chữ khác nhau khi đối chiếu theo vị trí mảng là hệ quả của việc bỏ nút, không phải chỉnh câu chữ của cùng một luật.
- **Cùng commit, điểm:** Ở **199/1.200** vector, **737** ô `score.namPhai[*].score` và **737** ô `annualScore` giảm; điểm nền giảm từ **1 đến 14** điểm. Ví dụ vector 5 (chỉ số từ 0), `namPhai[1]` từ **78 → 64**, `Thuận Lợi → Trung Hòa`. `effectiveMajorStars`, `tierVi`, `summaryVi` cũng đổi tương ứng; điểm Toàn Thư và khảo giờ không đổi. Suite 3 không đổi thêm.
- **`50b218d → dcfdcfb → 8c261b4`:** không có trường sai khác mới trong 1.200 vector Suite 1 hoặc 120 vector Suite 3. Kết luận này chỉ áp dụng cho hai fixture và các output chúng thực sự bao phủ.

[Bảng diff từng đường dẫn JSON](core-04-rust-golden-fields-2026-12-14.json) ghi số lần đổi, chỉ số vector và ví dụ trước/sau. `*` gộp chỉ số mảng; `@len` là độ dài. Các trường DAG đổi theo vị trí được diễn giải theo ID ở trên.

## Cách chạy và kiểm chứng

1. Xuất từng commit bằng `git archive`; chạy mỗi bản trong thư mục nguồn và `CARGO_TARGET_DIR` riêng. Windows, `rustc 1.99.0`, `x86_64-pc-windows-gnullvm`, cùng SHA-256 Cargo.lock `334811fe488fbed2f31500344b7efb69a686da41fb65aa4c68f70710c7ae7da3`.
2. Chạy nguyên bản `cargo test --manifest-path rust/Cargo.toml --locked --offline --release -p sovana-solver --test lockstep -- --test-threads=1`. Bản probe tạm chép test, in cả sáu digest thay cho sáu assertion digest cuối, ghi JSONL theo vector (Suite 1: chart/DAG/rectification/score; Suite 3: DAG/score). Giữ những assertion khác và không dùng trạng thái probe để gọi golden xanh.
3. Kiểm tra số lượng và thứ tự vector; so sánh đệ quy mọi trường, kiểu, giá trị và độ dài mảng; ghép DAG theo `nodeId`/`conflictId` để tách xóa phần tử khỏi đổi nội dung. Loại lần chạy dùng chung cache vì cho kết quả mâu thuẫn khi chuyển commit.

Không thay golden, engine hoặc WASM, không push, không deploy. Giữ kết quả `fail` cho golden rộng; CORE-04 chỉ đóng phần điều tra.
