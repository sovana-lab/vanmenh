# UI-20 · Kiểm thử Frontend Android thật trên MuMu Headless (16/12/2026)

- **Phạm vi:** MuMu Headless Android 12 (`vmindex=0`, `Android Device`, `ALT-AL10`, `com.android.chromium 110.0.5481.154.1` / CDP `Chrome/110.0.5481.154`, `maxTouchPoints=5`, `color-mix=false`) qua ADB (`127.0.0.1:16384`) + `adb reverse` tới máy chủ loopback (`127.0.0.1`), chỉ dùng dữ liệu giả tổng hợp. Không chạm Samsung Galaxy A03s (`UI-02` giữ `blocked`), không gọi production, không mở LAN.
- **Hai viewport mobile:** `360×720 CSS px` (`720x1600 @ 320dpi`) và `412×835 CSS px` (`824x1830 @ 320dpi`), thao tác chạm/vuốt thật qua CDP `Input.dispatchTouchEvent`.

## 1. Lượt nền `1ff941b` → 4 lỗi thật bắt được trên Android Chrome

- **Kết quả lượt nền (`1ff941b`, 32 màn):** `26 PASS / 3 FAIL` (0 tràn ngang, 0 lỗi Axe WCAG AA, 0 lỗi console/mạng; bắt được 4 lỗi UX/mobile thật):
  1. **P1 Touch targets (`HourSourceCheck.tsx`):** 5 điều khiển `< 43.5px` ở cả hai viewport (`Giờ` `80×42`, `Phút` `80×42`, `Quy ước giờ Tý muộn` `218×39`, `Từ giờ` `150×39`, `Đến giờ` `150×39`).
  2. **P2 Trùng tiêu đề (`PlainReadingView.tsx:404`):** `<h2>Tình cảm</h2>` + `<h3>Tình cảm</h3>` lặp liên tiếp trên `reviewedCard` (`1991-09-27 12:00`, `II.14.11`), thiếu `data-testid` khung nguồn và thiếu khoảng cách giữa nút cuối bài đọc (`L475`).
  3. **P2 Hợp bàn trên mobile (`HopBanModal.tsx`):** cảnh báo thiếu dữ liệu và báo cáo 3 tab sinh bên dưới vùng nhìn không tự cuộn vào khung hình khi bấm gửi.
  4. **P3 Placeholder (`HopBanModal.tsx:403`):** `Năm DL` `"1900–2100"` bị cắt ở `360px` (`"1900–2"`).

## 2. Lượt chốt cuối `84ed5be` — **31/31 PASS, 0 FAIL, 30/30 màn sạch**

- **Build xác minh:** `pnpm --filter @vanmenh/web build` đạt; JS chính `dist/assets/index-Bt2YIokw.js` = **`226.051 B`** (`< 280.000 B`, `+0 B` so với `1ff941b`), **`0` tệp `.map`**.
- **Đỏ → Xanh cho cả 4 lỗi bắt được ở `1ff941b`:**
  1. `HourSourceCheck.tsx`: cả 5 điều khiển đo đúng **`44px`** ở cả `360×720` và `412×835` (`Giờ` `80×44`, `Phút` `80×44`, `Quy ước giờ Tý muộn` `226×44`, `Từ giờ` `150×44`, `Đến giờ` `150×44`) → **0/30 màn có nút/ô dưới 44px**.
  2. `PlainReadingView.tsx`: chỉ còn một `<h2>Tình cảm</h2>` (`h3s=[]`), `[data-testid="reviewed-card-source"]` hiển thị và mở được bằng chạm, khoảng cách nút đáy bài đọc đạt **`16px`**.
  3. `HopBanModal.tsx`: cảnh báo `role="alert"` (`360px: y=600–679`; `412px: y=712–790`) và báo cáo 3 tab (`360px: top=33`; `412px: top=44`) cuộn thẳng vào vùng thấy ngay khi bấm gửi.
  4. `HopBanModal.tsx`: placeholder đổi thành `"VD 1995"` (sạch 100% tại `412px`; ghi chú nhỏ không chặn tại `360px`: chữ số `5` sát mép padding phải).
- **Hành trình thiếu giờ (`Chart C: 1997-04-20 UNKNOWN`):** vào bài 3 trụ theo ngày ngay lập tức, hiển thị khối mới `date-only-bazi-observations` (**5** quan sát *Tử Bình Chân Thuyên*, **0** nhãn `Thân Vượng/Nhược`) và `date-only-bazi-caveats` (**3** giới hạn bắt buộc), **0** 12 cung giả; `HourSourceCheck` so sánh `07:30–11:30` và quay lại bài ngày đạt; gọi `/api/rectification/init|step` thật từ Chrome Android đạt (0 câu hình thể, 0 lệch điểm/0 hỏi lại qua 3 lượt bỏ qua, 3 lượt `_NA` giữ `IN_PROGRESS`/`isInconclusive=true`); 4/4 biến thể sửa URL (`lock=`, `hs=estimated`, `hosp=1`) + tải lại trang không nâng cấp giờ ước tính.
- **Hành trình có giờ (`Chart A: 1994-05-19 21:30`, `Chart B: 1990-03-15 00:30`, `Phu Thê 14.11: 1991-09-27 12:00`):** 6 chương đọc liền mạch (`206–214ms`), **5/5** khối đối chiếu Bát Tự *Tử Bình Chân Thuyên* tách riêng trên Chart A, hiện `II.19` và `III.4` sao lưu động, Chart B VCD+Triệt không thăng cấp sao mượn, Tật Ách chỉ dữ kiện văn hóa, **0** nút đọc sâu/dễ hiểu trùng lặp/ngày đẹp/100 năm/chia sẻ/audio/nên làm–nên tránh; 12 Cung + ngăn chi tiết Vaul đạt.
- **Vệ sinh toàn bộ 30 màn:** **0/30** tràn ngang (`scrollWidth === innerWidth`), **0/30** vùng chạm `< 43.5px`, **0/30** vi phạm Axe WCAG AA nghiêm trọng/tới hạn, bàn phím mềm Android mở (`mInputShown=true`, `visualViewport` co đúng) không che ô nhập hay nút gửi, **0** lỗi console/page/request cục bộ/request ngoài.
- **Dọn dẹp sau chạy:** đã tắt `serve-e2e.mjs`, gỡ `adb forward`/`adb reverse`, khôi phục `wm size 1080x1920`, `wm density 280`, `wm user-rotation free`, và tắt sạch MuMu VM `0` (`is_android_started: false`). Kết quả này là bằng chứng giả lập Android bổ sung, **không thay thế Galaxy A03s thật (`UI-02` giữ `blocked`)**.

## 3. Lượt Đợt 2 cuối (`ff1abda`, bundle web trùng từng byte với `3329e16`) — **31/31 PASS, 0 FAIL, 35/35 màn sạch**

- **Build & Môi trường:** `pnpm --filter @vanmenh/web build` đạt; JS chính `dist/assets/index-C6gd2dgF.js` = **`226.051 B`** (`< 280.000 B`, `+0 B`), `0` `.map`. MuMu VM `0` (`Android Device`, Android `12` `ALT-AL10`, `com.android.chromium 110.0.5481.154`, ADB `127.0.0.1:16385`, `maxTouchPoints=5`, CDP touch thật) trên cả hai viewport **`360×720`** và **`412×835 CSS px`**.
- **Đủ 5/5 cung ngoài bài đọc trên Toàn Bàn 12 Cung (`DualLayerPalaceSheet` lớp học thuật `palace-grounded-tan-bien`):** Chart A xác minh trực tiếp **Phụ Mẫu** (`4` quy tắc), **Nô Bộc** (`1`), **Thiên Di** (`2`), **Huynh Đệ** (`2`) cùng tạm dừng trung thực `Kình Dương` trên **Tử Tức**; Chart B xác minh **Tử Tức** (`3` quy tắc `II.13.2.4/3.22/3.39`) → đủ **5/5 cung**; mọi `<summary>` đo đúng **`44px`**, mở/đóng mượt bằng chạm, `0px` tràn ngang, `0` từ cấm đếm con/tử vong, `0` lỗi `.;`. **Tật Ách** mở lớp học thuật xác nhận **`0`** `palace-grounded-tan-bien` và **`0`** `II.11`.
- **Bài ngày thiếu giờ (Chart C `1997-04-20 UNKNOWN`) & 6 chương (Chart A/B):** hiển thị đồng thời `date-only-bazi-observations` (`5` quan sát *Tử Bình Chân Thuyên*) + `date-only-bazi-caveats` (`3` giới hạn) và khối tách riêng `date-only-tan-bien-context` (`II.16.1` Mùa sinh + `II.22` Nạp Âm), `0` 12 cung giả, `0` `Thân Vượng/Nhược`; Chart A hiện `ban-than-tan-bien-birth-context` (`summary 44.8px`), `0` lỗi `.;`, `5/5` Bát Tự tách riêng, `II.19` + `III.4` đầy đủ.
- **Hợp bàn & Vệ sinh 35/35 màn:** placeholder `Năm DL` là **`"1995"`** không còn bị cắt tại `360px` (`+18.4px` dư mép phải), cảnh báo và báo cáo 3 tab tự cuộn vào vùng nhìn; **0/35** tràn ngang, **0/35** nút/ô `< 43.5px`, **0/35** vi phạm Axe WCAG AA, **0** lỗi console/page/request cục bộ/request ngoài. Đã dọn server/adb, khôi phục hiển thị và tắt sạch MuMu VM `0` (`is_android_started: false`). `UI-02` (Galaxy A03s thật) vẫn giữ `blocked`.
