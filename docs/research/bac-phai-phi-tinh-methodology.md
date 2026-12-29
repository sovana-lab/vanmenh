# Bắc Phái Phi Tinh Tứ Hóa (Khâm Thiên / Lương Nhược Du / Hà Lạc) — Đặc Tả Học Thuật & Ánh Xạ Runtime

> **Phạm vi:** Tài liệu chuẩn hóa cho `api/_lib/schoolMethodology.ts` và system prompt của `workers/vanmenh-ai/src/index.ts`.
> **Nguồn kiểm chứng:** `sovana-kernel@0.7.0` (`dist/sihua.js`, `dist/types.d.ts`, `loadZiweiAxiom('bac-phai-phi-tinh')`), `api/_lib/bundle.ts`, `api/_lib/expertQa.ts`, `api/_lib/expertScoring.ts`, `api/_lib/expertSynthesis.ts`, `api/_lib/readingEvidenceBuilder.ts`, `apps/web/src/types/viewModels.ts`, `apps/web/src/components/palace-editorial/palaceGeometry.ts`, cùng giáo trình Bắc Phái Phi Tinh (Lương Nhược Du / Hà Lạc / Khâm Thiên Môn).

---

## 1. Nguyên tắc sắt của Bắc Phái Phi Tinh (18 tinh diệu thuần khiết)

Bắc Phái Phi Tinh lấy **Cung vị làm khung xương (Thể)**, **Tứ Hóa làm khí và dụng thần (Dụng)**, **Tinh diệu làm hình tượng/phương tiện**. Toàn bộ phép luận giải chỉ vận hành trên đúng **18 tinh diệu thuần khiết**:

- **14 Chính tinh:** Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh, Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân.
- **4 Tả/Hữu/Xương/Khúc (thời/phụ tinh tham gia Tứ Hóa):** `Tả Phụ` (biến thể chính tả `Tả Phù`), `Hữu Bật`, `Văn Xương`, `Văn Khúc`.

> **Lưu ý đồng bộ tên sao trong mã nguồn:** `sovana-kernel` (`sihuaByStem[8]`) và `expertScoring.ts` chuẩn hóa thành **`Tả Phụ`**, còn `readingEvidenceBuilder.ts` (`BAC_PHAI_SIHUA_BY_STEM['Nhâm']`) đang ghi **`Tả Phù`**. `schoolMethodology.ts` **bắt buộc** chuẩn hóa `'Tả Phù' -> 'Tả Phụ'` (và alias `'Giao Hữu' <-> 'Nô Bộc'`) trước khi tra cứu vị trí sao.

**TUYỆT ĐỐI KHÔNG sử dụng** trong luận giải Bắc Phái Phi Tinh:
- Miếu / Vượng / Đắc / Lợi / Bình / Hãm (`brightness` — phải coi là `null`).
- Tuần Trung Không Vong, Triệt Lộ Không Vong (`tuanTrung`, `trietLo`, `tuanBranches`, `trietBranches`).
- Lục Sát / Bại tinh (Kình Dương, Đà La, Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp), Lộc Tồn, Thiên Mã, Khôi/Việt, Đào Hoa, Hồng Loan, Cô Thần, Quả Tú, tạp tinh.
- Vòng Thái Tuế (`thaiTueLabel`), Vòng Tràng Sinh (`trangSinhLabel`), Vòng Bác Sỹ (`bacSyLabel`).
- Tam Không (`tamKhongTypes`), Tứ Linh (`tuLinhPresent`), Lưu Động Tinh (`luuDongTinh`), Cách cục Nam Phái/Toàn Thư (`structuredPatterns`, `dinhTapReport`).

---

## 2. Sinh Niên Tứ Hóa A/B/C/D & Lai Nhân Cung

### 2.1. Bản chất Nhân – Quả – Tượng – Số

Sinh Niên Tứ Hóa (an theo **Thiên Can năm sinh**) là phần **Tiên Thiên / Thể** — khí chất bẩm sinh và kịch bản nhân quả đi theo cả đời:

| Ký hiệu | Tứ Hóa | Trục Tượng Số | Bản chất cốt lõi | Biểu hiện đời thường |
| :---: | :--- | :--- | :--- | :--- |
| **A** | **Hóa Lộc** | Nhân / Khởi duyên (Dương Mộc–Kim tùy phái, khí sinh) | Duyên khởi, phúc phần, lưu thông, nhiều, cởi mở | Cơ hội, thu nhập, sự yêu thích, dễ mở lối nhưng dễ tán nếu thiếu điểm giữ |
| **B** | **Hóa Quyền** | Lực / Thực thi (biến động nhanh, mạnh) | Chủ động, kiểm soát, năng lực, cạnh tranh, đột phá | Nắm quyền, tự lực, dám gánh trách nhiệm; quá mức hóa cứng đầu, va chạm |
| **C** | **Hóa Khoa** | Danh / Điều hòa (chậm, bền, văn khí) | Quý nhân, uy tín, học thuật, giải ách, minh bạch | Giữ thể diện, được nâng đỡ, hóa giải xung đột, tư duy mạch lạc |
| **D** | **Hóa Kỵ** | Quả / Thu liễm (điểm chốt cuối cùng) | Chấp trước, trách nhiệm, nợ duyên, thu nạp hoặc tổn hao | Nơi bận tâm nhất, nơi dồn lực và gặt kết quả (hoặc gặp vướng mắc/trì trệ) |

### 2.2. Lai Nhân Cung (來因宮)

- Là cung trên 12 địa bàn có **Thiên Can cung trùng Thiên Can năm sinh** (nếu trùng hai cung, kernel chọn `primaryBranchIndex`, đồng thời lưu `allMatchingBranches`).
- **Ý nghĩa:** Nguồn khởi phát của cả 4 hóa A/B/C/D.
  - Rơi vào **Lục Nội (Ngã Cung)**: tự lập, tự chủ cầm lái cuộc đời (`Tự lập nội lực`).
  - Rơi vào **Lục Ngoại (Tha Cung)**: nhân duyên xã hội, gia đình, đối tác dẫn dắt (`Nhân duyên ngoại cảnh`).
  - Có **Tự Hóa** trên Lai Nhân Cung (`isTuHoaOnLaiNhan`): khí Thể tự biến chuyển, vận đời hay tự đổi nhịp.

### 2.3. Bảng 10 Thiên Can Tứ Hóa (khớp `sovana-kernel` `bac-phai-phi-tinh`)

| `stemIndex` | Thiên Can | A — Hóa Lộc | B — Hóa Quyền | C — Hóa Khoa | D — Hóa Kỵ | Khẩu quyết Bắc Phái |
| :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| 0 | Giáp | Liêm Trinh | Phá Quân | Vũ Khúc | Thái Dương | 甲廉破武陽 |
| 1 | Ất | Thiên Cơ | Thiên Lương | Tử Vi | Thái Âm | 乙機梁紫陰 |
| 2 | Bính | Thiên Đồng | Thiên Cơ | Văn Xương | Liêm Trinh | 丙同機昌廉 |
| 3 | Đinh | Thái Âm | Thiên Đồng | Thiên Cơ | Cự Môn | 丁陰同機巨 |
| 4 | Mậu | Tham Lang | Thái Âm | Hữu Bật | Thiên Cơ | 戊貪陰右機 |
| 5 | Kỷ | Vũ Khúc | Tham Lang | Thiên Lương | Văn Khúc | 己武貪梁曲 |
| 6 | **Canh** (*) | Thái Dương | Vũ Khúc | **Thái Âm** | **Thiên Đồng** | 庚陽武陰同 |
| 7 | Tân | Cự Môn | Thái Dương | Văn Khúc | Văn Xương | 辛巨陽曲昌 |
| 8 | **Nhâm** (*) | Thiên Lương | Tử Vi | **Tả Phụ** | Vũ Khúc | 壬梁紫左武 |
| 9 | Quý | Phá Quân | Cự Môn | Thái Âm | Tham Lang | 癸破巨陰貪 |

(*) **Biến thể truyền thừa phổ biến được `sovana-kernel` hỗ trợ:**
- **Can Canh (`GengSihuaVariant`):**
  - `default` / `duong-vu-am-dong`: Thái Dương – Vũ Khúc – **Thái Âm** – **Thiên Đồng** *(chuẩn Lương Nhược Du / Toàn Thư / Bắc Phái trong repo)*
  - `duong-vu-dong-am`: Thái Dương – Vũ Khúc – **Thiên Đồng** – **Thái Âm** *(lưu ý: `nam-phai` dùng bảng này)*
  - `duong-vu-phu-dong`: Thái Dương – Vũ Khúc – **Thiên Phủ** – **Thiên Đồng**
  - `duong-vu-phu-tuong`: Thái Dương – Vũ Khúc – **Thiên Phủ** – **Thiên Tướng**
  - `duong-vu-dong-tuong`: Thái Dương – Vũ Khúc – **Thiên Đồng** – **Thiên Tướng**
- **Can Nhâm (`NhamSihuaVariant`):**
  - `default` / `luong-tu-ta-vu`: Thiên Lương – Tử Vi – **Tả Phụ** – Vũ Khúc *(chuẩn Bắc Phái / Khâm Thiên / Toàn Thư)*
  - `luong-tu-phu-vu`: Thiên Lương – Tử Vi – **Thiên Phủ** – Vũ Khúc *(biến thể Nam Phái)*

---

## 3. Cung Can Phi Hóa (12 cung phát động)

### 3.1. Phân chia Ngã Cung (Lục Nội) vs Tha Cung (Lục Ngoại)

Khớp chính xác với `loadZiweiAxiom('bac-phai-phi-tinh').phiTinhMeta` trong `sovana-kernel`:

- **Ngã Cung (`LUC_NOI_CUNG` — 6 cung của ta):** `Mệnh`, `Tài Bạch`, `Quan Lộc`, `Điền Trạch`, `Tật Ách`, `Phúc Đức`.
- **Tha Cung (`LUC_NGOAI_CUNG` — 6 cung của người/cảnh):** `Huynh Đệ`, `Phu Thê`, `Tử Tức`, `Thiên Di`, `Nô Bộc` *(alias Bắc Phái: `Giao Hữu`)*, `Phụ Mẫu`.
- **Cung Kho / Tứ Mộ (`tuMoBranches`, `khoPalaceNames`):** Địa chi Thìn (`4`), Tuất (`10`), Sửu (`1`), Mùi (`7`) và cung `Điền Trạch`.

### 3.2. Các quy luật động lực cốt lõi

1. **Lộc tùy Kỵ tẩu (祿隨忌走) / Lộc truy nhân – Kỵ định quả:** Không bao giờ dừng ở việc thấy Hóa Lộc mà kết luận cát. Phải truy xem Lộc ở đâu là **nguyên nhân / khởi điểm**, rồi lần theo **Lộc chuyển Kỵ** và **Kỵ nhập cung nào** để định **kết quả thực tế**.
2. **Lộc chuyển Kỵ & Kỵ chuyển Kỵ:** Từ cung `A` phi Lộc/Kỵ nhập cung `B`, lấy Thiên Can của cung `B` phi tiếp Hóa Kỵ sang cung `C` để đọc chuỗi nhân–quả `A → B → C` (thường dừng ở 2–3 bước hoặc khi gặp Tự Hóa / hồi quy về Ngã Cung hoặc Tha Cung).
3. **Phùng xung tất động (逢沖則動):** Hóa Kỵ nhập cung `X` đồng thời **xung thẳng đối cung `(X + 6) % 12`**. Khi Đại Vận/Lưu Niên đi vào cung `X` hoặc đối cung bị xung, sự kiện tất phát sinh (biến động, dời chuyển, bộc lộ vấn đề, ép buộc lựa chọn).
4. **Song Kỵ (điệp / kẹp / xung):**
   - **Đơn Kỵ:** Lo toan, để tâm, tốn công sức; chưa hẳn xấu nếu nhập Ngã Cung.
   - **Song Kỵ (2 Kỵ cùng nhập 1 cung hoặc 1 nhập 1 xung):** Dễ bộc lộ trở ngại, hao tổn, xung đột thực chất; nếu thêm tầng Lưu Niên/Đại Vận thành **Đa Kỵ**, cần ưu tiên phòng thủ.
5. **Kỵ nhập Ngã Cung vs Tha Cung:**
   - **Kỵ nhập Ngã Cung** (và không gặp Tự Hóa Ly Tâm làm rò rỉ): Thu gom, giữ lại, tự mình gánh trách nhiệm, "mỡ không chảy ruộng ngoài" (nhưng dễ áp lực nội tại). Riêng `Điền Trạch` / Tứ Mộ không Tự Hóa gọi là **Nhập Khố**.
   - **Kỵ nhập Tha Cung** (nhất là xung ngược về Ngã Cung hoặc gặp Tự Hóa Ly Tâm): Dễ phân tán, cho đi khó thu lại, phụ thuộc người khác, tổn hao ra bên ngoài.
6. **Xung Mệnh & Xung Đối Cung:** Khi cung `X` phi Kỵ nhập đối cung `(X + 6) % 12` gọi là *Kỵ xuất* (đẩy ra ngoài); khi bất kỳ cung nào phi Kỵ nhập `Thiên Di` sẽ xung thẳng `Mệnh` (`isXungMenh = true`).

---

## 4. Tự Hóa Ly Tâm (`→`) & Tự Hóa Hướng Tâm (`←`)

Xét cung `b ∈ {0..11}` có Thiên Can `stem_b = palace[b].stemIndex` và đối cung `opp = (b + 6) % 12`. Gọi `Sihua(stem)` là bộ 4 sao `[Lộc, Quyền, Khoa, Kỵ]`.

- **Tự Hóa Ly Tâm (`LY_TAM`, mũi tên `→` hướng ra ngoài):**
  - Xảy ra khi sao `s ∈ Sihua(stem_b)` **tọa ngay tại chính cung `b`** (`TU_HOA_BAN_CUNG`).
  - **Ý nghĩa:** Khí của cung tự tán phát ra ngoài, khó giữ nguyên trạng; biến động nhanh, bộc lộ, tiêu hao hoặc tự đổi ý/đổi nhịp (ví dụ: Tài tự Hóa Lộc dễ chi thoáng/lộ tài; Tài tự Hóa Kỵ dễ hụt nhịp dòng tiền).
- **Tự Hóa Hướng Tâm (`HUONG_TAM`, mũi tên `←` hướng vào trong):**
  - Xảy ra khi sao `s ∈ Sihua(stem_b)` **tọa tại đối cung `opp`** (`TU_HOA_HUONG_TAM` nhìn từ đối cung `opp` đang nhận lực kéo của `b`; còn trong `sovana-kernel`, cung `b` ghi nhận `oppositeOutwardTransforms` với `kind = 'HOA_XUAT_DOI_CUNG'`, và cung `opp` ghi nhận `centripetalTransforms`!).
  - **Cảnh báo góc nhìn cho kỹ sư:** Luôn phân biệt rõ **cung phát can** (`sourceBranchIndex = b`) và **cung chứa sao** (`targetBranchIndex = opp`) để không vẽ ngược chiều mũi tên.
  - **Ý nghĩa:** Đối cung tạo lực kéo/hội tụ về trục `b ↔ opp`, có tính thu hút, bồi đắp, gắn kết hoặc ràng buộc song phương giữa hai cung đối diện.
- **Song Tự Hóa (`hasSongTuHoa = true`):**
  - `SONG_LY_TAM`: ≥ 2 Tự Hóa Ly Tâm tại cùng cung `b`.
  - `SONG_HUONG_TAM`: ≥ 2 Tự Hóa Hướng Tâm tại cùng cung `b`.
  - `LY_TAM_VA_HUONG_TAM`: Đồng thời có cả Ly Tâm và Hướng Tâm (biến động cực mạnh trên trục `b ↔ opp`).

```ts
// Quy tắc toán học tất định cho schoolMethodology.ts
const opp = (b + 6) % 12;
const tuple = getBacPhaiSihuaTuple(palaces[b].stemIndex, gengVariant, nhamVariant);
// Ly Tâm tại b: sao thuộc tuple nằm trong 18 sao chính/phụ của palaces[b]
// Hướng Tâm (b phát can đánh vào opp): sao thuộc tuple nằm trong 18 sao của palaces[opp]
```

---

## 5. Thể – Dụng Tam Tài (Tiên Thiên → Hậu Thiên → Ứng Kỳ)

| Tầng | Thành phần | Vai trò | Quy tắc kích hoạt |
| :--- | :--- | :--- | :--- |
| **1. Tiên Thiên (Thể)** | Lai Nhân Cung + Sinh Niên Tứ Hóa A/B/C/D + 12 cung địa bàn tĩnh | Định nền tảng, cấu trúc nhân quả, khu vực được/mất trọn đời | Không đổi theo thời gian; mọi biến động hậu thiên phải "pháp tượng" (quy chiếu) về tầng Thể |
| **2. Hậu Thiên (Dụng)** | Đại Vận 10 năm (`daiHanSihua` hoặc `dongHan` khi tuổi < Cục số) | Mở bối cảnh nhân duyên 10 năm, định cung "Mệnh Đại Vận" | Dùng Thiên Can cung Đại Vận phi A/B/C/D; kiểm tra có điệp/xung Sinh Niên Tứ Hóa không |
| **3. Ứng Kỳ (Kích hoạt)** | Lưu Niên (`luuNienSihua`) → Lưu Nguyệt (`luuNguyetSihua`) → Lưu Nhật / Lưu Thời | Điểm rơi thời gian xảy ra sự kiện | Sự kiện rõ nét khi **Trùng điệp Tam Tài** (ví dụ: Đại Vận Kỵ + Lưu Niên Kỵ cùng nhập hoặc xung 1 trục; hoặc Đại Vận Lộc gặp Lưu Niên Lộc nhưng cần kiểm tra Kỵ đi kèm) |

**Quy tắc đọc Trùng điệp:** `Điệp Lộc` mở cửa cơ hội nhân đôi; `Điệp Kỵ` (≥ 2 Kỵ đồng cung hoặc đối xung) là điểm nén cần chủ động phòng ngừa; `Lộc Kỵ giao chiến` (Lộc và Kỵ cùng cung hoặc đối xung) là vừa có cơ hội vừa có áp lực/đánh đổi.

---

## 6. Exact Runtime Field Mapping (CRITICAL cho kỹ sư)

### 6.1. `chart.ziweiBacPhaiPhiTinh` (`ZiweiChartIR` — `sovana-kernel@0.7.0`)
- **Điều kiện tồn tại:** **Chỉ được sinh** khi `compileChartIR({ ..., includeBacPhaiPhiTinh: true })` (xem `bundle.ts:1498`). Nếu `false`/bỏ trống, field này là `undefined` và `bundle.ts` sẽ fallback về `nam-phai`.
- **Các field có sẵn:** `silo` (`'bac-phai-phi-tinh'`), `siloNameVi`, `gender`, `yinYangLabelVi`, `direction`, `menhBranch`, `thanBranch`, `menhChuStar`, `thanChuStar`, `cucNumber`, `cucNameVi`, `banMenhNapAmVi`, `tuViBranch`, `thienPhuBranch`, `tuanTrungBranches`, `trietLoBranches`, `palaces: ZiweiPalaceIR[]`, `thaiTueTamHopTuLinh`, `luuNien`.
- **Cảnh báo độ thuần khiết:** `ZiweiChartIR` gốc **chưa tự lọc** tạp tinh / độ sáng / Tuần-Triệt / vòng sao. Việc lọc sang 18 sao thuần khiết hiện chỉ mới làm cục bộ ở `expertQa.ts` (`pureSheet`) và `readingEvidenceBuilder.ts`.

### 6.2. `ZiweiMultiLayerSihuaIR` (trả về từ `analyzeZiweiMultiLayerSihua`)
- **Lưu ý tên kiểu:** **`WebMultiLayerSihuaViewModel` KHÔNG TỒN TẠI** trong `apps/web/src/types/viewModels.ts`.
- **Các field chính trong `sovana-kernel`:** `silo`, `gengVariant`, `nhamVariant`, `laiNhanCung` (`stemIndex`, `stemVi`, `primaryBranchIndex`, `primaryBranchVi`, `primaryPalaceName`, `allMatchingBranches`, `palaceGroup`, `flights`, `hasLyTamOnLaiNhan`, `hasHuongTamOnLaiNhan`, `isTuHoaOnLaiNhan`, `tuHoaClass`, `theDung`), `dongHan`, `banMenhSihua`, `daiHanSihua`, `luuNienSihua`, `luuNguyetSihua`, `luuNhatSihua`, `luuThoiSihua`, `tuHoaByBranch`, `incomingPhiTinhByBranch`, `outboundPhiTinhByBranch`, `phiCungMatrix`.
- **Gap trong `bundle.ts`:** Chỉ truyền `gengVariant`, **chưa truyền `nhamVariant`** vào `analyzeZiweiMultiLayerSihua(...)`.

### 6.3. `WebZiweiSheetViewModel` (`bundle.ts` `mapZiweiSheet()` vs `viewModels.ts`)
- **Có trên wire (khi `silo === 'bac-phai-phi-tinh'`):**
  - `silo`, `siloLabelVi`, `gengSihuaVariant`, `cucNumber`, `cucNameVi`, `napAmVi`, `menhBranch`, `thanBranch`, `palacesByBranch`, `luuNienSihua`, `nguyetHan`, `luuNienSummary`, `laiNhanCung`, `dongHan`, `daiHanSihua`, `daiHanCycles`, `luuNguyetSihua`.
  - **Chỉ có khi `includeXray === true`** (`bundle.ts:1753` truyền `includePhiCungMatrix = includeXray`): `phiCungMatrix`, `outboundPhiTinhByBranch`.
- **Lệch kiểu / thiếu trong `viewModels.ts`:**
  - `outboundPhiTinhByBranch` **có emit ở `bundle.ts:291`** nhưng **chưa được khai báo** trên `WebZiweiSheetViewModel` trong `viewModels.ts`!
  - `phiCungMatrix` bị type là `unknown[][][]` (thực tế là `ZiweiPhiTinhFlightIR[][][]`).
  - `laiNhanCung.flights` bị type là `unknown[]` (thực tế là `ZiweiPhiTinhFlightIR[]`).
  - `laiNhanCung.theDung` thiếu `dungTargets`, `noiCungFlightCount`, `ngoaiCungFlightCount`.
  - `mapZiweiSheet()` **chưa strip** `tuanTrung`, `trietLo`, `tuanBranches`, `trietBranches`, `thaiTueLabel`, `trangSinhLabel`, `bacSyLabel`, `tamKhongTypes`, `tuLinhPresent`, `luuDongTinh`, `structuredPatterns`, `dinhTapReport`, `brightness`.

### 6.4. `WebPalaceViewModel` & `palaceGeometry.ts`
- **Field Phi Tinh trên `WebPalaceViewModel`:** `branchIndex`, `branchVi`, `stemIndex`, `stemVi`, `palaceName`, `isMenh`, `isThan`, `daiHanStartAge`, `daiHanEndAge`, `majorStars`, `minorStars`, `selfTransforms`, `oppositeOutwardTransforms`, `centripetalTransforms`, `tuHoaClass`, `hasSongTuHoa`, `songTuHoaKind`, `incomingPhiTinh`.
- **Lệch kiểu so với kernel:** `selfTransforms` / `oppositeOutwardTransforms` trong `viewModels.ts` thiếu `tuHoaDirection` và `'TU_HOA_HUONG_TAM'`; `centripetalTransforms` thiếu `kind`, `tuHoaDirection`, `targetBranchIndex`, `targetBranchVi`, `targetPalaceName`; `incomingPhiTinh` thiếu `landingBranchIndex`, `landingBranchVi`, `landingPalaceName`, `isXungMenh`, `isXungDoiCung`, `isNhapKho`.
- **Cách vẽ mũi tên ở `palaceGeometry.ts` (`computePhiArrowPaths`):** Neo vào biên trong của Thiên Bàn 2×2 (`[100..300] × [100..300]` trong viewBox `400×400`), dùng cung cong Bézier `Q`. **Chỉ đọc `incomingPhiTinh`** (`IN` = phi vào cung đang chọn, `SELF` = cung tròn khi `fromBranchIndex === activeBranch`, `OUT` = quét cung khác có `fromBranchIndex === activeBranch && relation === 'NHAP_CUNG'`). **Chưa đọc** `outboundPhiTinhByBranch` hay `centripetalTransforms`.

### 6.5. Các field **KHÔNG tồn tại** trên API — `schoolMethodology.ts` phải tự tính tất định
Không được bịa field từ API; `schoolMethodology.ts` phải tự tính từ `palace.stemIndex` + bảng 10 Thiên Can Tứ Hóa (và lọc 18 sao, chuẩn hóa `Tả Phù -> Tả Phụ`, `Giao Hữu <-> Nô Bộc`):
1. `phiCungMatrix` / `outboundPhiTinhByBranch` khi payload đi qua `includeXray = false`.
2. Chuỗi **Lộc chuyển Kỵ** và **Kỵ chuyển Kỵ** (2–3 bước `A → B → C`).
3. Cờ **Song Kỵ / Đa Kỵ** (điệp cung, kẹp cung, đối xung giữa 3 tầng Thể – Dụng – Ứng kỳ).
4. Cờ **Lộc Kỵ giao chiến** và **Trùng điệp Tam Tài** (Tiên Thiên ↔ Đại Vận ↔ Lưu Niên / Lưu Nguyệt).
5. **Nhập Khố bị rò rỉ (`isKhoLeaking`)** khi `outboundPhiTinhByBranch` không có mặt (Nhập Tứ Mộ / Điền Trạch + có Tự Hóa Ly Tâm).
6. Phân biệt rõ **Tự Hóa Ly Tâm (`→`)** vs **Tự Hóa Hướng Tâm (`←`)** kèm `sourceBranchIndex` và `targetBranchIndex` khi `tuHoaDirection` bị lược bỏ trên `WebPalaceViewModel`.

---

## 7. AI System Prompt Rubric & Strict Forbidden List

### 7.1. Rubric 6 bước (dành cho `workers/vanmenh-ai/src/index.ts` & `schoolMethodology.ts`)

1. **Lọc thuần khiết 18 tinh diệu:** Chỉ giữ 14 Chính tinh + `Tả Phụ/Tả Phù`, `Hữu Bật`, `Văn Xương`, `Văn Khúc`. Loại bỏ toàn bộ độ sáng, tạp tinh, sát tinh, Tuần/Triệt, 3 vòng sao.
2. **Định Thể (Tiên Thiên):** Nêu rõ **Lai Nhân Cung** (`Ngã/Tha Cung`, có Tự Hóa không) và vị trí **Sinh Niên A/B/C/D** (Lộc/Quyền/Khoa/Kỵ).
3. **Lần mạch Phi Hóa:** Phân tích cung chủ đề (Ngã hay Tha Cung) → phi Lộc/Kỵ đi đâu → **Lộc chuyển Kỵ / Kỵ chuyển Kỵ** để chốt kết quả; nêu rõ **xung đối cung / xung Mệnh / Nhập Khố** nếu có.
4. **Xét Tự Hóa Ly Tâm / Hướng Tâm:** Chỉ ra rõ chiều `→` (tán/biến động ra ngoài) hoặc `←` (kéo/hội tụ từ đối cung), đặc biệt nếu có Song Tự Hóa.
5. **Đối chiếu Tam Tài (Ứng Kỳ):** Nối `Bản Mệnh (Thể) → Đại Vận / Đồng Hạn (Dụng) → Lưu Niên / Lưu Nguyệt (Ứng kỳ)` để chỉ mốc thời điểm đáng chú ý (Điệp Lộc, Điệp Kỵ, Phùng xung tất động).
6. **Chuyển hóa đời thường:** Diễn giải bằng tiếng Việt rõ ràng, trung dung, nêu **điểm thuận + điểm cần giữ + 1–2 hành động cụ thể**, có ghi chú rõ nếu dùng biến thể Canh/Nhâm.

### 7.2. Strict Forbidden List (CẤM tuyệt đối)

- ❌ **CẤM** nhắc đến `Miếu`, `Vượng`, `Đắc`, `Lợi`, `Bình`, `Hãm` hoặc độ sáng sao.
- ❌ **CẤM** nhắc đến `Tuần`, `Triệt`, `Tuần Trung`, `Triệt Lộ`, `Tam Không`, `Tứ Linh`.
- ❌ **CẤM** dùng vòng `Thái Tuế`, `Tràng Sinh`, `Bác Sỹ` hoặc `Lưu Động Tinh` (`Lưu Kình/Đà/Lộc/Mã/Tang/Hổ/Khốc/Hư`).
- ❌ **CẤM** dùng tạp tinh/sát tinh ngoài 18 sao (`Kình Dương`, `Đà La`, `Hỏa Tinh`, `Linh Tinh`, `Địa Không`, `Địa Kiếp`, `Lộc Tồn`, `Thiên Mã`, `Thiên Khôi`, `Thiên Việt`, `Đào Hoa`, `Hồng Loan`, `Cô Thần`, `Quả Tú`, v.v.).
- ❌ **CẤM** mượn cách cục Nam Phái/Toàn Thư (`structuredPatterns`, `dinhTapReport`) hoặc tam hợp cục lý tĩnh làm kết luận chính.
- ❌ **CẤM** kết luận cát ngay khi thấy Hóa Lộc mà bỏ qua đường Kỵ / Tự Hóa Ly Tâm (`Lộc tùy Kỵ tẩu`).
- ❌ **CẤM** bịa các field không tồn tại trong API (`WebMultiLayerSihuaViewModel`, v.v.) hoặc nhầm chiều Ly Tâm ↔ Hướng Tâm.
- ❌ **CẤM** chẩn đoán bệnh lý cơ quan, phẫu thuật, tử kỳ, hay phán quyết tuyệt đối/mê tín (giữ đúng ranh giới tham khảo văn hóa).
