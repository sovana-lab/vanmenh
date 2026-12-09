# Design Spec — Chặng 2: App iOS/Android 1-Domain (Chống Dịch Ngược) & Trải Nghiệm Cá Nhân Hóa Hàng Ngày ("Nhật Vận Hôm Nay")

**Date:** 2026-12-09  
**Status:** Proposed for Approval  
**Scope:** `vanmenh` (Web + Cloudflare Worker + Capacitor iOS/Android Thin Native Shell)

---

## 1. Mục tiêu & Ràng buộc cốt lõi
1. **1 domain duy nhất (`vanmenh.app` / `vanmenh-tuvi.vercel.app`)** phục vụ đồng thời Web, iOS và Android — không nhân đôi backend hay chi phí vận hành.
2. **Chống dịch ngược (Anti-Reverse Engineering) ở mức kiến trúc:** Không nhúng bất kỳ thuật toán an sao (`sovana`), file KB cổ thư (`kb/`), WASM hay API key nào vào bundle `.apk` / `.ipa`.
3. **Qua duyệt Apple App Store (Guideline 4.2 — Minimum Functionality):** Không phải WebView rỗng; tích hợp các tính năng native mang giá trị thật cho người dùng hằng ngày.
4. **Tăng tỷ lệ quay lại mỗi ngày (Daily Retention):** Biến Vận Mệnh từ công cụ "xem 1 lần rồi đóng" thành thói quen mở mỗi sáng 30 giây qua **Nhật Vận Hôm Nay**.

---

## 2. Kiến trúc App iOS & Android: Thin Native Shell (Capacitor)

```
┌──────────────────────────────────────────────────────────┐
│  iOS (.ipa) / Android (.apk) — Capacitor Thin Shell      │
│  • WKWebView / Android WebView -> https://vanmenh.app    │
│  • Native Plugins ONLY:                                  │
│    1. Local/Push Notifications (Nhắc Nhật Vận 07:00)     │
│    2. Haptics (Rung thật khi Gieo Quẻ & Chạm Cung)       │
│    3. Native Share Sheet & Lưu Ảnh Lá Số vào Photos      │
│    4. Secure Storage (Lưu hồ sơ ngày sinh cục bộ)        │
│  • ZERO sovana engine / ZERO KB / ZERO API keys in app   │
└───────────────────────────┬──────────────────────────────┘
                            │ HTTPS (Certificate Pinning optional)
                            ▼
┌──────────────────────────────────────────────────────────┐
│  1 Domain Duy Nhất (Vercel + Cloudflare Worker Edge)     │
│  • Vercel (12/12 functions): sovana-kernel, WASM, KB     │
│  • Cloudflare Worker (vanmenh-ai): AI Synthesis + TTS    │
│  • Chi phí thêm cho Mobile App: 0 đồng server            │
└──────────────────────────────────────────────────────────┘
```

### Bảo mật & Chống dịch ngược
- **Giải nén `.apk` / `.ipa` thu được gì?** Chỉ thấy vỏ Capacitor + cấu hình URL + plugin native. Toàn bộ thuật toán an sao, luận giải, KB cổ thư và AI prompt nằm 100% ở phía server.
- **Bảo vệ API:** Ràng buộc `Origin` / App Attest (iOS) / Play Integrity (Android) + per-IP rate limiting + edge caching trên Cloudflare Worker.
- **Chi phí cố định dự kiến:**
  - Server/Edge: giữ nguyên gói Vercel + Cloudflare hiện tại (0 đồng thêm).
  - Store fees (chỉ phát sinh khi phát hành chính thức): Google Play \$25 một lần; Apple Developer \$99/năm. (Giai đoạn test có thể cài PWA + APK trực tiếp trên Android/A03s với 0 đồng).

---

## 3. Trải nghiệm Cá nhân hóa Hàng ngày — "Nhật Vận Hôm Nay"

Khi người dùng đã lập lá số 1 lần (lưu cục bộ trên thiết bị, không cần đăng nhập), mỗi sáng mở web/app sẽ thấy ngay thẻ **Nhật Vận Hôm Nay** dành riêng cho lá số của họ:

1. **Can Chi Ngày Hôm Nay × Lá Số Bản Mệnh (100% tất định, 0 tốn token AI):**
   - Cung bị Lưu Nhật kích hoạt (vd: *Hôm nay Lưu Nhật nhập cung Tài Bạch — gặp Hóa Lộc*).
   - **Điểm Vận Hôm Nay** (`0–100` + trạng thái: *Hanh Thông / Cân Bằng / Thận Trọng*).
   - **1 Việc Nên Làm & 1 Việc Nên Tránh** cụ thể cho ngày hôm nay.
   - **2 Giờ Hoàng Đạo hợp bản mệnh** (lọc theo Thiên Can / Địa Chi ngày + Mệnh chủ, không phải giờ chung chung cho mọi người).
2. **Nghe Thầy nhắc sáng (20–30 giây):**
   - 1 chạm nghe bản tóm tắt Nhật Vận hôm nay (~200 ký tự, siêu nhẹ & cache theo `(chartSha256, YYYY-MM-DD)`).
3. **Nhắc nhở buổi sáng (Native Notification 07:00):**
   - Ví dụ: *"Sáng nay (Canh Ngọ) Lưu Nhật hội Lộc Tồn tại Quan Lộc — thuận lợi chốt việc trước 11h. Chạm để xem giờ đẹp hôm nay."*
4. **Nhật ký Gieo Quẻ & Chiêm Nghiệm (Habit Loop):**
   - Chấm 1 chạm cuối ngày (*Hôm nay đúng cảm nhận không?*) để tinh chỉnh trải nghiệm và giữ chuỗi thói quen.

---

## 4. Lộ trình triển khai đề xuất (sau khi duyệt Spec)
- **Phase 2A (Web + PWA trước, 0 đồng):** Xây API/Engine `Nhật Vận Hôm Nay` (tái sử dụng `trach-nhat` / `sovana-kernel`, không tăng số lượng Vercel function vượt 12!) + thẻ `NhatVanTodayCard` trên đầu app + lưu hồ sơ mặc định.
- **Phase 2B (Android APK test trên Galaxy A03s):** Khởi tạo `apps/mobile` (Capacitor Thin Shell) trỏ về 1 domain duy nhất, gắn Haptics + Local Notifications 07:00 + Share Sheet, build & test trực tiếp trên máy thật A03s qua ADB.
- **Phase 2C (iOS & Store Release):** Bổ sung iOS target + App Icon/Splash + kiểm tra checklist Apple Guideline 4.2 trước khi submit.
