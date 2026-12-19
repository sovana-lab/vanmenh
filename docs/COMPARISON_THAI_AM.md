# Đối chiếu VẬN MỆNH ↔ Thái Âm (com.h2lab.thaiam v5.1.2)

Tài liệu này đối chiếu bản web VẬN MỆNH (repo này) với ứng dụng *Thái Âm — Vận Số Tử Vi*
(`com.h2lab.thaiam`, versionName 5.1.2, versionCode 336). Thông tin về Thái Âm được lấy từ phân tích
APK (Hermes bytecode v96 + `AndroidManifest` + Firestore/Cloud Functions quan sát được), **không**
lấy từ nội dung trả phí của họ.

## 1. Kiến trúc hai bên

| | Thái Âm | VẬN MỆNH (`tuvi-master/vanmenh`) |
|---|---|---|
| Client | React Native + Expo (Hermes v96), split APK, Android/iOS | React + TypeScript + Vite PWA (offline-first), chạy cả web & điện thoại |
| Backend | Firebase (Auth, Firestore, Functions asia-east1, App Check, Remote Config) + Cloud Run `thai-am-api` + VNPAY/RevenueCat | **Không backend trạng thái**: Vercel Serverless Functions (`/api/*`), không DB, không lưu dữ liệu, zero-login |
| Engine tính toán | Viết trong bundle JS của họ, không kiểm chứng được | `sovana-geo-time` / `sovana-kernel` / `sovana-solver` (TS + Python + Rust/WASM same-lockstep), ephemeris JPL DE440s 1900–2100 |
| Tài khoản | Bắt buộc đăng nhập (Google / SĐT) mới xem được lá số | Không cần tài khoản; dữ liệu nằm trong localStorage/`#hash` |
| Giá | 4 gói: Khởi đầu 249.000đ · Toàn cảnh 499.000đ (299k→499k) · Trọn đời 599.000đ · referral miễn phí | **0đ** (AGPL-3.0-only, dual-license cho thương mại) |

## 2. Tính năng: cái họ có, cái ta có

| Tính năng | Thái Âm | VẬN MỆNH |
|---|---|---|
| Lá số Tử Vi 12 cung | ✅ 3 phái? (không rõ, ẩn trong JS) | ✅ 3 silo tách bạch: **nam-phai**, **toan-thu**, **bac-phai-phi-tinh** |
| An sao | ẩn | ✅ **105 sao** (nam-phai/toan-thu) · **104 sao** (bắc phái) + **9 Lưu Động Tinh**, Tứ Hóa, Nguyệt Hạn |
| Chuẩn giờ sinh | có (múi giờ, kinh độ) | ✅ Giờ Mặt Trời Thật (Jean Meeus), múi giờ lịch sử VN `1945 UTC+9`, `1960–1975` Bắc UTC+7 / Nam UTC+8, GIS 63↔34 tỉnh |
| Luận giải 12 cung (văn dài) | ✅ **điểm mạnh**: văn LLM theo từng cung, 6 chương nghe "kể chuyện" | ⚠️ Có 6 chương Chuyên Gia + `ExpertQaTab` 7 chủ đề theo KB 1.863 rule, **nhưng văn ngắn hơn**, chưa ngang độ "mượt" của LLM thuê |
| Vận hạn (Nhật/Nguyệt/Tiểu/Đại vận) | ✅ gói Toàn cảnh mới mở Đại Vận | ✅ 10 Đại Vận 100 năm + Lưu Niên/Lưu Nguyệt + timeline scrubber |
| Lịch Vạn Niên / Lịch Ngày | ✅ 100 năm (1930–2029) + 95 văn khấn + 16 lễ tiết + 30 ngày kỷ niệm | ✅ **vừa tích hợp**: `@vanmenh/kb/almanac` + `GET /api/almanac` (36.525 ngày, 95 văn khấn, 120 tuổi trọn đời, MBTI, bói phương Đông, 4.035 danh ngôn) |
| Bát Tự / Tứ Trụ | ❌ | ✅ Định lượng, Dụng Thần, 10 Đại Vận, hợp xung hình hại |
| Chu Dịch / Lục Hào | ❌ | ✅ Tăng San Bốc Dịch, gieo quẻ 3D, nhật ký nghiệm lý 1–3 tháng |
| Hợp bàn 2 lá số | ❌ | ✅ 3 chế độ (hôn nhân / đối tác / cha mẹ–con), 8 mạch phi tứ hóa |
| Định bàn giờ sinh (rectification) | ❌ | ✅ 96 câu hỏi phân tầng Bayes, 12 lá số ứng viên |
| Chọn ngày tốt (Trạch Nhật) | ✅ "Tìm ngày tốt" | ✅ `POST /api/trach-nhat` + tab `TrachNhatTab` (căn cứ cổ thư) |
| Theo lịch pháp cổ điển | thiên "linh nghiệm", ít nguồn | ✅ `knowledge/` public-domain kinh điển, trích dẫn nguyên văn + Hán–Việt |
| Chat AI | ✅ "Bảo" (thầy Tuệ Minh / Hữu Đức), khoá theo gói/credit | ✅ `FloatingAiChatWidget` + `/api/agent` (MCP), dùng LLM + KB, miễn phí |
| Nghe luận giải (audio) | ✅ TTS "nghe rảnh tay" | ❌ chưa có (cần audio pipeline) |
| App native iOS/Android | ✅ | ⚠️ PWA cài được (add-to-home), **chưa có app store** |
| Paywall/gói/upsell | ✅ many: 4 tier, voucher, referral, sale countdown | ❌ không có (free 100%) |
| Hợp đồng dữ liệu/kiểm chứng | ❌ (server ẩn, Firestore rules) | ✅ differential tests, golden corpus, parity tests |
| API cho agent / MCP | ❌ | ✅ `sovana-mcp`, `/skill.md`, `/llms.txt`, OpenAPI |

## 3. Những điểm Thái Âm còn hơn (ưu tiên lấp)

1. **Văn luận giải dài**: họ sinh văn dài theo từng cung (LLM), đọc "mượt"; VẬN MỆNH hiện là KB rule →
   đoạn nhặt từng rule. → cần nối `readingAgent` (đã có) + KB + Bát Tự vào để sinh **bản 6 chương dài**
   theo từng lá số, kèm trích nguồn.
2. **Audio TTS** "nghe rảnh tay" — chưa có; có thể dùng TTS Web Speech / Vercel OG giọng đọc.
3. **App native** — PWA đã cài được, nhưng chưa có gói APK/IPA (Tauri/Capacitor) cho người quen app.
4. **Onboarding funnel + value story** — họ làm tốt phần kể chuyện (câu chuyện Thái Âm, 400k người dùng,
   testimonial) → VẬN MỆNH đang "kỹ thuật" thẳng vào form.
5. **Xuất ảnh Retina** — họ có, ta có `RetinaPosterModal` (tương đương).

## 4. Những điểm VẬN MỆNH hơn hẳn (giữ vững)

- **Deterministic + kiểm chứng được** (3 silo, 1863 rule, 105 sao, lockstep TS/Py/Rust, golden test).
- **100% mim phí, không tài khoản, không lưu dữ liệu** (họ lưu Firestore + auth + App Check).
- **Chuyên sâu**: Bát Tự, Lục Hào, Hợp Bàn, Định Bàn Bayes, Trạch Nhật, MCP/agent — họ không có.
- **Lịch Vạn Niên 100 năm** — vừa có, dữ liệu offline (không cần mạng).
- **Kho cổ thư public-domain** + trích dẫn nguyên văn.

## 5. Kết luận

Thái Âm hơn ở **nội dung văn kể chuyện + app store + audio + funnel**, không hơn ở **engine, kiến thức,
chiều sâu tính toán hay quyền riêng tư**. VẬN MỆNH nên lấp đúng 2 khoảng trống "cảm xúc":
luận giải dài (LLM + KB, có nguồn) và audio; còn lại giữ lợi thế miễn phí + kiểm chứng được.

---

*Ghi chú kỹ thuật Thái Âm (đã kiểm chứng khi phân tích APK): Firebase project `thaiam-prod`,
`google_api_key` nằm trong `res/values/strings.xml`, Anonymous Auth đang bật, các callable
`information_api`/`user_api` không đòi App Check; `unlock_palace` mở cung theo từng yêu cầu; client chỉ
kiểm tra `package_type` + `unlock[]` trong doc `horoscopes/{id}`. Không dùng lại tài sản/nội dung của họ.*

## 6. Cập nhật 2026-12-20

- **Luận giải dài (long-form)**: `shared/longReading.ts` dựng 6 chương văn xuôi liền mạch từ dữ liệu
  của chính chương (không bịa thêm dữ kiện), mỗi chương ≥ 5 đoạn, tổng 6 chương > 1.500 từ, hoàn
  toàn offline / deterministic (không gọi LLM, không tốn tiền) → render bằng `ChapterLongForm`.
  Tính ở client để **không** đội payload `/api/chart/bundle` (các test ngân sách 14KB gzip vẫn xanh).
- **Audio TTS**: nút "Đọc to" trong mỗi chương dùng Web Speech API (vi-VN), miễn phí, không mạng.
- Khoảng trống còn lại: funnel onboarding/kể chuyện, app store wrapper, chat AI (hiện có
  `/api/agent` + `FloatingAiChatWidget`, đang nghèo ngữ cảnh hơn Thái Âm).

### 6.1 Đính chính sau khi kiểm tra kỹ (cùng ngày)

Kiểm tra lại đường đọc chính `apps/web/src/components/plain-reading/PlainReadingView.tsx`:
bản luận giải dài và audio **đã có sẵn** ở đó dưới dạng `DeepChapterDocumentV2` + `ReadingAudioPlayer`
+ `lib/voiceTts.ts` (`ChunkedSpeechPlayer`, chọn giọng vi-VN, chia đoạn đọc, pause/resume).

- Số đo thực tế (test ngân sách trong repo): **mỗi chương 480–850 từ** (Tật Ách 380–540), 6 chương →
  **~3.000–4.500 từ** cho một lá số — không hề ngắn hơn Thái Âm.
- TTS trong app đã là chunked player đầy đủ (không phải “chưa có”).

⇒ `shared/longReading.ts` + `ChapterLongForm` (vừa thêm) là lớp bổ sung cho `ExpertHandbookTab`
(studio inspector), không phải view đọc chính. Khoảng trống thật sự so với Thái Âm còn lại:
**funnel onboarding / kể chuyện** và **độ sâu ngữ cảnh của AI chat**, chứ không phải luận giải dài hay audio.
