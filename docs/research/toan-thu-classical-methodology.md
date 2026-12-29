# Hồ Sơ Nghiên Cứu Học Pháp: Tử Vi Đẩu Số Toàn Thư (Trần Đoàn / La Hồng Tiên — Cổ Điển)

> **Mục tiêu:** Cung cấp chuẩn học thuật cổ điển đã đối chiếu trực tiếp nguyên bản [`zh_ziwei_doushu_quanshu.md`](file:///e:/tuvi-master/knowledge/public-domain-classics/markdown/zh_ziwei_doushu_quanshu.md), kho tri thức [`vanmenh_rules.json`](file:///e:/tuvi-master/vanmenh/kb/vanmenh_rules.json) và luồng tổng hợp [`expertSynthesis.ts`](file:///e:/tuvi-master/vanmenh/api/_lib/expertSynthesis.ts) để kỹ sư áp dụng vào `workers/vanmenh-ai/src/index.ts` và `api/_lib/schoolMethodology.ts`.
> **Phạm vi kiểm chứng:** Mọi câu phú Hán tự và số dòng `L*` đều trích trực tiếp từ bản `zh_ziwei_doushu_quanshu.md` (Minh bản *Gia Tĩnh Canh Tuất* 1550, bài tựa của La Hồng Tiên — `羅洪先`, `L120`). Các điểm còn tranh luận giữa các dị bản cổ thư đều gắn nhãn minh bạch.

---

## 1. Bản sắc học pháp Toàn Thư (Đối chiếu Nam Phái Tân Biên & Bắc Phái Phi Tinh)

Học pháp *Tử Vi Đẩu Số Toàn Thư* (sau gọi tắt **Toàn Thư**) vận hành theo cấu trúc **"Định Cách → Xét Phú → Cân Sao → Đoán Hạn"** dựa trên nguyên văn cổ thư Trung Hoa (Quyển 1: *Thái Vi Phú, Hình Tính Phú, Tinh Viên Luận, Đẩu Số Chuẩn Thằng, Phát Vi Luận, Chư Tinh Vấn Đáp Luận, Đẩu Số Cốt Tủy Phú, Định Phú/Quý/Bần Tiện/Tạp Cục*; Quyển 2: *An Tinh Lệ & 12 Cung*; Quyển 3: *Luận Nhân Mệnh Nhập Cách, Luận Cách Tinh Số Cao Hạ, Hạn Vận*).

| Trục phương pháp | **Toàn Thư (Cổ điển — La Hồng Tiên)** | **Nam Phái (*Tân Biên* — Vân Đằng Thái Thứ Lang)** | **Bắc Phái Phi Tinh (Tứ Hóa / Khâm Thiên)** |
| :--- | :--- | :--- | :--- |
| **Đơn vị luận cốt lõi** | **Cổ Cách Cục** + **Phú Cổ** + **Chính tinh nhập miếu / thất hãm** | Mệnh–Thân, Cục–Mệnh, **Vòng Thái Tuế** (4 thế cục), **Tràng Sinh / Bác Sỹ**, Tuần/Triệt | **Sinh Niên Tứ Hóa (A/B/C/D)**, **Phi Hóa cung can**, Tự Hóa ly tâm/hướng tâm |
| **Hệ sao trọng tâm** | 14 Chính tinh + Lục Cát + Tứ Sát (`羊陀火鈴`) + Không Kiếp + Lộc Mã + Hình/Diêu/Khốc/Hư | 14 Chính tinh + ~100+ phụ tinh (bao gồm đầy đủ vòng Thái Tuế, Bác Sỹ, Tràng Sinh, Tuần/Triệt) | Rút gọn ~18 sao (14 chính tinh + Tả Hữu Xương Khúc; một số phái thêm Lộc Tồn) |
| **Nguyên tắc "Tam phương – Đối cung"** | Nhấn *"đối cung chi thể dụng, tam hợp chi nguyên lưu"* (*Cốt Tủy Phú*, `L609`) và *"thủ bất như chiếu hợp"* | Trọng Tam Phương Tứ Chính + Giáp cung + Nhị hợp theo hệ cung Việt hóa | Trọng tuyến Lục Nội / Lục Ngoại, đường bay Lộc–Quyền–Khoa–Kỵ (nhân quả cung) |
| **Phép định cấp độ lá số** | Hai tầng: **Nhập Cách** (Thượng/Thứ/Bình/Hạ) & **Tương phối Tinh–Số** 9 bậc (*Luận Cách Tinh Số Cao Hạ*, `L992–1026`), cân nhắc **Âm Dương thuận nghịch** & **ngày/đêm sinh** | Cân bằng Cục–Mệnh sinh khắc, Âm Dương thuận/nghịch lý, Miếu/Vượng/Đắc/Bình/Hãm | Không chấm hạng cách cục; xét chuỗi chuyển kỵ / phùng kỵ / nhập khố / xuất khố |
| **Cơ sở Tứ Hóa** | Chỉ dùng **Sinh Niên Tứ Hóa** (`安禄权科忌四星变化诀`, `L1698–1706`) — **không** dùng Phi Hóa cung can | Dùng Sinh Niên Tứ Hóa + Lưu Tứ Hóa (Đại Hạn / Lưu Niên) | Cốt lõi là **12 cung can phi hóa** + Tự Hóa + Điệp Hạn |
| **Cách đặt tên cung & độ sáng** | *Thê Thiếp* (`妻妾`), *Tử Tức* (`子女`), *Nô Bộc* (`奴僕`), *Tướng Mạo/Phụ Mẫu* (`相貌/父母`); độ sáng thiên về **Miếu / Vượng / Địa / Hãm** (ví dụ `discourseComposer.ts` đổi `Lợi địa` → `Bình`) | *Phu Thê*, *Tử Tức*, *Nô Bộc*, *Phụ Mẫu*; 5 bậc chuẩn Miếu / Vượng / Đắc / Bình / Hãm | Không lấy miếu hãm làm thước đo chính; trọng vị trí Tứ Hóa và thể–dụng |

**Ba nguyên lý cổ pháp bắt buộc giữ trong *Toàn Thư*:**
1. **Cách Cục trước, chi tiết sao sau:** *"先明格局，次看眾星"* (*Cốt Tủy Phú*, `L606`). Phải kiểm tra lá số có **nhập cách** (và có bị **phá cách** bởi sát/kỵ/không vong hay không) rồi mới luận từng sao rời.
2. **Thủy–Hỏa / Âm–Dương & Sinh–Khắc nội tại:** *"辨生剋制化以定窮通"* (*Đẩu Số Chuẩn Thằng*, `L230`). Ngũ hành cục và thời điểm sinh (ngày sinh ưa Thái Dương, đêm sinh ưa Thái Âm — `L1351`) quyết định độ thuần của cách.
3. **Thế đứng Miếu/Hãm song hành với Cứu giải:** *"入廟為奇，失度為虛"* (*Thái Vi Phú*, `L125`), *"諸星吉，逢凶也吉；諸星凶，逢凶也凶"* (`L139`), nhưng *"若居陷地又加殺化忌，為下格之命，不以入格而論也"* (`L987`). Tức là cổ thư **luôn kiểm tra điều kiện phá cách** trước khi khen.

---

## 2. Hệ thống Cổ Cách Cục kinh điển (16 cách cốt lõi)

> **Lưu ý hiệu đính học thuật:** Cột *Định danh & Nguồn* ghi đúng câu chữ `zh_ziwei_doushu_quanshu.md`. Các cách có sai khác giữa cổ bản và cách gọi phổ thông hiện đại (ví dụ *Liêm Trinh Văn Vũ* vs *Kiêm Văn Vũ*, *Nhật Nguyệt Tịnh Minh*, *Hình Tù Giáp Ấn*) được ghi chú thẳng ở cột *Phá cách & Lưu ý kiểm chứng*.

| # | Tên cách cục (Việt / Hán) | Điều kiện thành cách chuẩn *Toàn Thư* | Phá cách / Lưu ý kiểm chứng | Diễn giải đời thường (không định mệnh) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Quân Thần Khánh Hội** (`君臣慶會`) | Tử Vi + Tả Phụ + Hữu Bật đồng thủ Mệnh, đẹp nhất khi hội Thiên Tướng, Vũ Khúc, Thái Âm (*Định Quý Cục #6*, `L901`). | Thiếu Tả Hữu hoặc gặp Sát–Phá–Kỵ–Không Kiếp kẹp chiếu thì giảm tính điều phối; *"帝遇凶徒雖獲吉而無道"* (`L157`). | Tố chất dẫn dắt đi kèm năng lực tập hợp cộng sự tin cậy; mạnh nhất khi biết phân quyền rõ ràng. |
| 2 | **Phủ Tướng Triều Viên** (`府相朝垣`) | Mệnh tại **Dần hoặc Thân**, Thiên Phủ và Thiên Tướng ở Tài Bạch / Quan Lộc triều về Mệnh (*Q.3*, `L1278`: *"府相朝垣千鍾食祿"*). Cung khác gọi là thứ cách. | Không Kiếp, Tứ Sát hoặc Hóa Kỵ xung phá làm giảm độ bền nền tảng; cần tránh bảo thủ, ngại thay đổi. | Hợp môi trường tổ chức ổn định, quản trị nguồn lực và uy tín nghề nghiệp bền vững. |
| 3 | **Cơ Nguyệt Đồng Lương** (`機月同梁`) | Mệnh tại **Dần hoặc Thân**, tam phương tứ chính hội đủ Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương (*Q.3*, `L1318`). | Nguyên văn *Q.3* `L1318` ghi rõ: *"加吉不論，無吉無殺亦是平常人，凶殺空劫化忌為下格"* — không phải hễ đủ 4 sao là đại quý. | Tư duy hệ thống, lập kế hoạch, chuyên môn – dịch vụ – quản trị công; phát huy tốt hơn trong khuôn khổ rõ luật. |
| 4 | **Sát Phá Lang** (`殺破狼`) | Thất Sát, Phá Quân, Tham Lang tam hợp Mệnh–Tài–Quan. *Cốt Tủy Phú* `L635`: *"七殺破軍宜出外"*; `L680`: *"武破貞貪沖合曲全固貴"*. | Bản thân cách là **động cách** không tự động tốt: *Q.1* `L138` cảnh báo *"七殺破軍專依羊鈴之虐"*; tối kỵ lạc hãm hội Không Kiếp, Kỵ, Hình. | Hợp mở đường, đổi mới, làm việc áp lực cao hoặc đi xa lập nghiệp; cần kỷ luật quản trị rủi ro. |
| 5 | **Nhật Nguyệt Tịnh Minh** (`日月並明`) | *Cốt Tủy Phú* `L633`: *"日月並明，佐九重於堯殿"*. Thường xét **Thái Dương ở Tỵ/Thìn** và **Thái Âm ở Dậu/Tuất** cùng sáng (hoặc Dần–Ngọ–Tuất / Tỵ–Dậu–Sửu tùy bản chú). | **Cảnh báo `VM-TT-014` (`disputed`):** Câu phú `L633` & `L907` **chưa khóa duy nhất** cặp Tỵ–Dậu; phải kiểm độ sáng thật và sinh ngày/đêm (`L1351`). | Hai mặt chủ động (biểu hiện bên ngoài) và tinh tế (tích lũy bên trong) cùng sáng; làm việc minh bạch dễ tạo tiếng vang. |
| 6 | **Nhật Chiếu Lôi Môn** (`日照雷門` / `日出扶桑`) | Thái Dương cư **Mão** (cung Chấn = Lôi Môn) thủ Mệnh hoặc Quan Lộc; *Q.3* `L1326` ghi ưu tiên **sinh ban ngày** (`晝生`), có bản mở rộng Thìn/Tý. | Gặp Cự Kỵ, Kình Đà hoặc Không Kiếp che ánh sáng thì công sức nhiều mà tiếng tăm chậm đến; chú ý sinh đêm giảm khí. | Khởi đầu năng lượng mạnh, thẳng thắn, giàu tinh thần tiên phong; hợp nghề cần hình ảnh và uy tín công khai. |
| 7 | **Nguyệt Lãng Thiên Môn** (`月朗天門` / `月落亥宮`) | Thái Âm cư **Hợi** thủ Mệnh (*Định Quý Cục #3*, `L898`); *Q.3* `L1339` ghi rõ **tuổi Tý, sinh ban đêm** (`子生人夜時生合局`) là đúng chuẩn nhất. | Sinh ban ngày hoặc gặp Hỏa–Linh–Kỵ–Không Kiếp thì giảm độ tĩnh; *Cốt Tủy Phú* `L682`: *lạc hãm thêm sát dễ lao lực*. | Trí tuệ trầm tĩnh, giỏi quan sát sâu và tích lũy bền bỉ; hợp nghiên cứu, tài chính, nghệ thuật, hoạch định dài hạn. |
| 8 | **Cự Nhật Đồng Cung** (`巨日同宮`) | Cự Môn và Thái Dương đồng cung tại **Dần** (đẹp hơn Thân vì Nhật đang lên). *Cốt Tủy Phú* `L632`: *"巨日同宮，官封三代"*. | Cự Môn Hóa Kỵ, Đà La, Hỏa Linh hoặc Thái Dương yếu ánh (cung Thân buổi chiều) dễ kéo sang thị phi, tranh luận vô ích. | Ánh sáng Nhật làm dịu tính nghi kỵ của Cự: mạnh về thuyết trình, pháp lý, giảng dạy, đối ngoại, phân tích. |
| 9 | **Mã Đầu Đới Kiếm** (`馬頭帶劍`) | *Thái Vi Phú* `L146`: *"馬頭帶劍，鎮衛邊疆"*. Cổ thư **tồn tại 2 dị giải**: (a) *Định Quý Cục #10* (`L905`) ghi *"謂馬有刃是也，不是居午格"* (Thiên Mã + Kình Dương); (b) *Q.3* `L1491` & `L1301` luận Kình Dương cư **Ngọ** (hoặc Đồng–Âm/Tham–Kình tại Ngọ, tuổi Bính/Mậu). | *Cốt Tủy Phú* `L659` cảnh báo *"非夭折則主刑傷"*; chỉ khi **hội nhiều cát tinh chế hóa** (`吉多勿論`, `L1491`) mới thành quyền uy. **Bắt buộc nêu rõ 2 dị giải khi luận!** | Bản lĩnh chịu va chạm cực cao, hợp lĩnh vực cạnh tranh/thực thi gấp nhưng dễ nóng nảy, quyết định vội nếu thiếu chốt an toàn. |
| 10 | **Hình Tù Giáp Ấn** (`刑囚夾印`) | Nguyên văn *Định Quý Cục #15* (`L910`): *"天刑廉貞同臨身命，主武勇之人"* (*Thái Vi Phú* `L147`: *"刑囚夾印，刑杖惟司"*). Thường gặp **Liêm Trinh + Thiên Tướng + Thiên Hình** (hoặc Kình Dương). | Không có cát tinh/Khoa/Quyền tiết chế thì dễ cứng nhắc, xung đột quy định, giấy tờ pháp lý (*Q.3* `L1284`: Liêm–Tướng–Kình đa hình). | Kỷ luật, chuẩn mực nguyên tắc cao; hợp pháp chế, kiểm soát tuân thủ, kỹ thuật an toàn, điều hành thực thi. |
| 11 | **Tử Phủ Đồng Cung** (`紫府同宮`) | Tử Vi và Thiên Phủ đồng tọa tại **Dần hoặc Thân** (*Cốt Tủy Phú* `L625`: *"紫府同宮終身福厚"*). | Không nên thiếu Tả/Hữu/Lộc/Xương Khúc (dễ thành *"cô quân"* hoặc tự mãn), kỵ Không Kiếp/Kỵ chiếu phá thế cân bằng. | Vừa có tầm bao quát (Tử Vi) vừa biết giữ nền tảng tài nguyên (Thiên Phủ); phát huy tốt khi có mục tiêu dài hạn. |
| 12 | **Liêm Trinh Văn Vũ / Kiêm Văn Vũ** (`兼文武格`) | **Đính chính nguyên bản:** Toàn Thư *Q.1* `L728` ghi tên chính thức là **`兼文武格`** (*Văn Khúc + Vũ Khúc* tại Thân Mệnh). *Còn cụm "Liêm Trinh Văn Vũ" (Liêm Trinh + Xương/Khúc)* là thuật ngữ phổ biến đời sau (so *Thái Vi Phú* `L159–160` và *Cốt Tủy Phú* `L651`). | `L651` cảnh báo ngược: *"文昌文曲會廉貞，喪命天年"* nếu hội sát/kỵ/hãm — **tuyệt đối không tự động khen Liêm–Xương–Khúc là cát cách** khi chưa kiểm sát tinh! | Kết hợp tư duy thực tế với thẩm mỹ/học thuật; nhưng nếu thiếu kỷ luật cảm xúc dễ rơi vào đa đoan, phân tán. |
| 13 | **Minh Châu Xuất Hải** (`明珠出海`) | Mệnh tại **Mùi Vô Chính Diệu**, Thái Dương cư **Mão** và Thái Âm cư **Hợi** tam hợp chiếu sáng (khác mô tả `VM-TT-015` bản rút gọn — **xem lưu ý dưới**). | **Đối chiếu kỹ:** Toàn Thư `L908` chỉ ghi *"見前批注"*; *Cốt Tủy Phú* `L634` viết *"三合明珠生旺地，穩步蟾宮"* (tam hợp Dần/Mão–Hợi–Mùi). Kỵ Hóa Kỵ, Kình Đà, Không Kiếp đóng tại Mệnh Mùi làm mờ ánh. | Khả năng thích ứng linh hoạt, học nhanh từ môi trường và người xung quanh; cần xây hệ giá trị cá nhân sớm. |
| 14 | **Thạch Trung Ẩn Ngọc** (`石中隱玉`) | Mệnh tại **Tý hoặc Ngọ** có **Cự Môn** độc tọa (*Cốt Tủy Phú* `L669`; *Q.1* `L736–738`: *"更得三方科祿照，石中隱玉是豐隆"*). | Phải có **Khoa / Lộc / Quyền** hoặc Lộc Tồn hội chiếu mới "mài ngọc lộ sáng"; thiếu cát tinh hoặc ngộ Kình–Hỏa–Kỵ thì dễ sắc miệng, khó được ghi nhận sớm. | Năng lực chiều sâu thường bộc lộ muộn sau rèn giũa thực tế; càng ít phô trương sớm, uy tín càng bền. |
| 15 | **Tham Hỏa Tương Phùng** (`貪火相逢` / `火貴格`) | Tham Lang và Hỏa Tinh (hoặc Linh Tinh — `貪鈴並守`) đồng cung **miếu vượng** tại Tứ Mộ (Thìn Tuất Sửu Mùi) chiếu/thủ Mệnh (*Q.1* `L740`, `L912`). | Bắt buộc miếu vượng & không bị Kình–Đà–Không–Kiếp–Kỵ phá; *"橫發橫破"* nếu thiếu tích lũy nền và quản trị tài chính. | Khát vọng lớn gặp chất xúc tác quyết liệt tạo bứt phá nhanh; thành tựu bền chỉ khi biết chốt thành quả và giữ nhịp. |
| 16 | **Khoa Quyền Lộc Củng** (`科權祿拱` / `三奇嘉會`) | Hóa Khoa, Hóa Quyền, Hóa Lộc cùng hội chiếu Mệnh–Tài–Quan (*Cốt Tủy Phú* `L627`, *Định Quý Cục #16* `L911`). | Tối kỵ **Hóa Kỵ / Không Kiếp** xung phá (*"祿逢沖破，吉處藏凶"*, `L134`) hoặc chính tinh gốc lạc hãm (*"苗而不秀，科名陷於凶神"*, `L624`). | Hội đủ ba đòn bẩy: cơ hội (Lộc), năng lực thực thi (Quyền), uy tín chuyên môn (Khoa) — nhưng vẫn phải chọn đúng trọng tâm. |

**Cảnh báo đối chiếu KB (`VM-TT-001..050`):**
Trong `vanmenh_rules.json` hiện có **5 rule `toan-thu` gắn `classicalStatus: "disputed"`** (`VM-TT-014` Nhật Nguyệt Tịnh Minh, `VM-TT-028` Khoa Minh Ám Lộc, `VM-TT-031` Mã Lạc Không Vong, `VM-TT-032` Nhật Nguyệt Tàng Huy, `VM-TT-035` Quân Tử Tại Dã). Khi AI tham chiếu, bắt buộc phải hiển thị caveats, **không** khẳng định tuyệt đối như định lý. Riêng `VM-TT-015` ghi *"đối cung Sửu Nhật Nguyệt đồng độ"* cần kỹ sư rà soát lại vì Mệnh Mùi + Nhật Mão + Nguyệt Hợi mới là chuẩn *tam hợp Minh Châu Xuất Hải* (`L634`).

---

## 3. Kho trích dẫn Phú cổ xác thực (Nguyên văn Hán tự · Hán-Việt · Nghĩa đời thường)

Toàn bộ câu trích dưới đây đối chiếu **trực tiếp từng ký tự** với [`zh_ziwei_doushu_quanshu.md`](file:///e:/tuvi-master/knowledge/public-domain-classics/markdown/zh_ziwei_doushu_quanshu.md). Tuyệt đối không phóng tác thêm chữ.

| Nguồn & Dòng | Nguyên văn Hán tự | Phiên âm Hán-Việt | Nghĩa đời thường (ứng dụng AI) |
| :--- | :--- | :--- | :--- |
| **Thái Vi Phú** (`L134`) | `祿逢沖破，吉處藏凶。馬遇空亡，終身奔走。` | *Lộc phùng xung phá, cát xứ tàng hung. Mã ngộ không vong, chung thân bôn tẩu.* | Cơ hội tài lộc đến kèm điểm hao hụt thì đừng vội chủ quan; làm việc di chuyển nhiều mà thiếu chốt kết quả thì vất vả dàn trải. |
| **Thái Vi Phú** (`L135`) | `生逢敗地，發也虛花。絕處逢生，生花不敗。` | *Sinh phùng bại địa, phát dã hư hoa. Tuyệt xứ phùng sinh, sinh hoa bất bại.* | Thành quả đến quá sớm thiếu nền dễ chóng tàn; ngược lại, đi qua khó khăn mà có điểm tựa phục hồi thì bền lâu. |
| **Thái Vi Phú** (`L136`) | `星臨廟旺，再觀生剋之機。命坐強宮，細察制化之理。` | *Tinh lâm miếu vượng, tái quan sinh khắc chi cơ. Mệnh tọa cường cung, tế sát chế hóa chi lý.* | Sao sáng hay cung mạnh chưa đủ để kết luận tốt; vẫn phải xem ngũ hành và cách sao hóa giải lẫn nhau. |
| **Thái Vi Phú** (`L137`) | `日月最嫌反背，祿馬最喜交馳。` | *Nhật Nguyệt tối hiềm phản bối, Lộc Mã tối hỷ giao trì.* | Ánh sáng và mục tiêu lệch pha làm tăng sự vất vả; nguồn lực (Lộc) đi cùng sự năng động (Mã) giúp mở rộng cơ hội. |
| **Thái Vi Phú** (`L139`) | `諸星吉，逢凶也吉。諸星凶，逢凶也凶。` | *Chư tinh cát, phùng hung dã cát. Chư tinh hung, phùng hung dã hung.* | Nền tảng tổng thể vững thì khó khăn trở thành bài rèn luyện; nền tảng đã mong manh mà cộng thêm va chạm thì dễ mất cân bằng. |
| **Thái Vi Phú** (`L151–152`) | `太陽居午，謂之日麗中天……太陰居子，號曰水澄桂萼` | *Thái Dương cư Ngọ, vị chi Nhật Lệ Trung Thiên... Thái Âm cư Tý, hiệu viết Thủy Trừng Quế Ngạc.* | Dương ở đỉnh trưa mang khí chất lãnh đạo minh bạch; Âm giữa đêm tĩnh mang trí tuệ sâu lắng, thanh khiết. |
| **Thái Vi Phú** (`L154`) | `日月守不如照合，蔭福聚不怕凶危。` | *Nhật Nguyệt thủ bất như chiếu hợp, Ấm Phúc tụ bất phạ hung nguy.* | Nhiều khi giữ khoảng cách hợp lý để chiếu sáng cho nhau (chiếu hợp) lại hiệu quả hơn gom hết vào một chỗ; tinh thần và phúc lực vững giúp đi qua biến cố. |
| **Thái Vi Phú** (`L159–160`) | `太陽會文昌於官祿，皇殿朝班……太陰會文曲於妻宮，蟾宮折桂` | *Thái Dương hội Văn Xương ư Quan Lộc, hoàng điện triều ban... Thái Âm hội Văn Khúc ư Thê cung, thiềm cung chiết quế.* | Uy tín công việc sáng khi đi cùng học thức bài bản; đời sống tình cảm – nghệ thuật tinh tế khi có sự đồng điệu tri thức. |
| **Đẩu Số Cốt Tủy Phú** (`L606`) | `先明格局，次看眾星。` | *Tiên minh cách cục, thứ khán chúng tinh.* | Phải nắm bức tranh cấu trúc lớn trước khi đi vào từng chi tiết sao lẻ. |
| **Đẩu Số Cốt Tủy Phú** (`L609`) | `第一先看福德，再三細考遷移，分對宮之體用，定三合之源流。` | *Đệ nhất tiên khán Phúc Đức, tái tam tế khảo Thiên Di, phân đối cung chi thể dụng, định tam hợp chi nguyên lưu.* | Khi luận sâu, luôn đọc kèm đời sống tinh thần (Phúc), môi trường bên ngoài (Di), trục xung chiếu (thể–dụng) và tam hợp. |
| **Đẩu Số Cốt Tủy Phú** (`L612`) | `命無正曜，夭折孤貧。吉有凶星，美玉瑕玷。` | *Mệnh vô chính diệu, yểu chiết cô bần. Cát hữu hung tinh, mỹ ngọc hà điếm.* | *Dịch hiện đại khử định mệnh:* Cung Mệnh không có chính tinh cần mượn đối cung và xem kỹ phụ tinh để định hướng (không luận yểu/bần); cát cách có sát tinh giống ngọc đẹp có vết nhỏ, cần quản trị điểm khuyết. |
| **Đẩu Số Cốt Tủy Phú** (`L624`) | `苗而不秀，科名陷於凶神；發不主財，禄主躔於弱地。` | *Miêu nhi bất tú, khoa danh hãm ư hung thần; phát bất chủ tài, lộc chủ triền ư nhược địa.* | Có năng lực và danh tiếng nhưng thiếu môi trường bền dễ "nở không kết trái"; làm ra tiền nhưng nền yếu thì khó giữ lâu. |
| **Đẩu Số Cốt Tủy Phú** (`L635`) | `七殺破軍宜出外，機月同梁作吏人。` | *Thất Sát Phá Quân nghi xuất ngoại, Cơ Nguyệt Đồng Lương tác lại nhân.* | Nhóm tiên phong hợp mở thị trường mới/đi xa; nhóm điều phối – trí tuệ hợp vai trò chuyên môn, hệ thống và quản trị chuẩn mực. |
| **Đẩu Số Cốt Tủy Phú** (`L669`) | `子午巨門石中隱玉，明祿暗祿錦上添花。` | *Tý Ngọ Cự Môn thạch trung ẩn ngọc, minh lộc ám lộc cẩm thượng thiêm hoa.* | Tài năng sâu kín cần mài giũa qua thời gian; có thêm nguồn lực nâng đỡ đúng lúc càng dễ bật sáng. |
| **Đẩu Số Cốt Tủy Phú** (`L672–673`) | `天同戌宮為反背，丁人化吉主大貴。巨門辰戌為陷地，辛人化吉祿崢嶸。` | *Thiên Đồng Tuất cung vi phản bối, Đinh nhân hóa cát chủ đại quý. Cự Môn Thìn Tuất vi hãm địa, Tân nhân hóa cát lộc tranh vanh.* | Minh chứng cốt lõi của phép **Phản vi kỳ cách**: vị trí bất lợi ban đầu vẫn xoay chuyển thành thế mạnh khi được Tứ Hóa đúng thời kích hoạt. |
| **Hình Tính Phú** (`L176–182`) | `原夫紫微帝座，生為厚重之容。天府尊星，也作純和之體……天梁穩重，心事玉潔冰清。` | *Nguyên phù Tử Vi đế tọa, sinh vi hậu trọng chi dung. Thiên Phủ tôn tinh, dã tác thuần hòa chi thể... Thiên Lương ổn trọng, tâm sự ngọc khiết băng thanh.* | Dùng để miêu tả **khí chất và phong thái hành vi** (chững chạc, thuần hòa, ngay thẳng) — **không** dùng để phán diện mạo dị tướng hay đạo đức tuyệt đối. |
| **Hình Tính Phú** (`L188–189`) | `星論廟旺最怕空亡，殺落空亡竟無威力。` | *Tinh luận miếu vượng tối phạ không vong, sát lạc không vong cánh vô uy lực.* | Không Vong làm giảm tính ổn định của cát tinh mạnh, nhưng đồng thời cũng kìm bớt độ gắt của sát tinh — luôn đọc hai chiều. |
| **Hình Tính Phú** (`L199`) | `貪狼同武曲，形小聲高而量大。` | *Tham Lang đồng Vũ Khúc, hình tiểu thanh cao nhi lượng đại.* | Ví dụ cách *Hình Tính Phú* gắn sao cặp với khí chất thực tế: quyết liệt, dứt khoát, sức chịu đựng và tầm nhìn rộng. |

> **Quy tắc đạo đức & an toàn dữ liệu:** Những câu phú cổ mang tính kỳ thị/định mệnh về bệnh tật, tử vong sớm, giới tính (*"nữ mệnh dâm tiện"*, *"yểu chiết"*, *"đại hạ tiện"*) **tuyệt đối không được lặp lại nguyên văn làm phán quyết** trên UI hoặc câu trả lời AI; chỉ dùng phần cấu trúc tinh học và chuyển ngữ sang ngôn ngữ hành vi hiện đại (đồng bộ bộ lọc `ORGAN_DISEASE_CLAIM_RE` & `II11_CITATION_RE` trong `expertSynthesis.ts`).

---

## 4. Bảng Tứ Hóa Toàn Thư (Đối chiếu dị bản & Nam Phái)

> **Phát hiện quan trọng từ nguyên bản nội bộ:** Câu quyết `安禄权科忌四星变化诀` tại [`zh_ziwei_doushu_quanshu.md:1700–1704`](file:///e:/tuvi-master/knowledge/public-domain-classics/markdown/zh_ziwei_doushu_quanshu.md#L1700-L1704) **ghi rõ**:
> ```
> 甲廉破武阳为伴，乙机梁紫月交侵，丙同机昌廉贞位，丁月同机巨门寻，
> 戊贪月弼机为主，己武贪梁曲最平，庚日武阴同为首，辛巨阳曲昌至临，
> 壬梁紫府武宿是，癸破巨阴贪狼停。
> ```

| Thiên Can | **Bản *Quanshu* nội bộ** (`L1700–1704`) | **Dị bản *Toàn Thư* / *Trung Châu* phổ biến** | **Nam Phái *Tân Biên*** | Trạng thái đồng thuận & Khuyến nghị kỹ thuật |
| :---: | :--- | :--- | :--- | :--- |
| **Giáp** (`甲`) | Liêm – Phá – Vũ – Dương | Giống hệt | Liêm – Phá – Vũ – Dương | ✅ Đồng thuận tuyệt đối |
| **Ất** (`乙`) | Cơ – Lương – Tử – Âm | Giống hệt | Cơ – Lương – Tử – Âm | ✅ Đồng thuận tuyệt đối |
| **Bính** (`丙`) | Đồng – Cơ – Xương – Liêm | Giống hệt | Đồng – Cơ – Xương – Liêm | ✅ Đồng thuận tuyệt đối |
| **Đinh** (`丁`) | Âm – Đồng – Cơ – Cự | Giống hệt | Âm – Đồng – Cơ – Cự | ✅ Đồng thuận tuyệt đối |
| **Mậu** (`戊`) | Tham – Âm – **Hữu Bật** – Cơ | Tham – Âm – **Hữu Bật** – Cơ *(thiểu số: Thái Dương Hóa Khoa)* | Tham – Âm – **Hữu Bật** – Cơ | ⚠️ Đồng thuận lớn; ghi chú dị bản cổ ít gặp (*Dương* Khoa) |
| **Kỷ** (`己`) | Vũ – Tham – Lương – Khúc | Giống hệt | Vũ – Tham – Lương – Khúc | ✅ Đồng thuận tuyệt đối |
| **Canh** (`庚`) | Nhật – Vũ – **Thái Âm** – Đồng | Nhật – Vũ – **Thiên Phủ** – Đồng *(hoặc Nhật – Vũ – Đồng – Âm)* | Nhật – Vũ – **Thái Âm** – Đồng | 🔴 **Tranh cãi lớn #1:** Xem ghi chú riêng bên dưới! |
| **Tân** (`辛`) | Cự – Dương – Khúc – Xương | Giống hệt | Cự – Dương – Khúc – Xương | ✅ Đồng thuận tuyệt đối |
| **Nhâm** (`壬`) | Lương – Tử – **Thiên Phủ** – Vũ | Lương – Tử – **Thiên Phủ** – Vũ | Lương – Tử – **Tả Phụ** – Vũ | 🔴 **Tranh cãi lớn #2:** Lệch trực tiếp Toàn Thư (*Thiên Phủ* Khoa) vs Tân Biên (*Tả Phụ* Khoa)! |
| **Quý** (`癸`) | Phá – Cự – Âm – Tham | Giống hệt *(một số bản cổ khác: Phá – Cự – Dương/Phủ – Tham)* | Phá – Cự – Âm – Tham | ⚠️ Đồng thuận rộng ở dòng Toàn Thư / Tân Biên |

**Ghi chú kỹ thuật bắt buộc cho `sihuaSchool` & UI (đồng bộ `VM-CC-062`):**
1. **Can Canh (`庚`):** *Toàn Thư* bản nội bộ (`L1702`) in `庚日武陰同為首` (trùng Nam Phái), nhưng **nhiều ấn bản Toàn Thư Đài Loan/Hồng Kông, *Trung Châu Phái* (Vương Đình Chi) và *Tử Vi Xiển Vi Lục*** lại dùng `庚陽武府同` (*Thiên Phủ Hóa Khoa*) hoặc `庚陽武同陰` (*Thiên Đồng Hóa Khoa, Thái Âm Hóa Kỵ*). Engine phải gắn cờ `sihuaVariant` minh bạch (không im lặng tráo bảng!).
2. **Can Nhâm (`壬`):** Nguyên bản *Toàn Thư* (`L1704`) chắc chắn là `壬梁紫府武` (**Thiên Phủ Hóa Khoa**), trong khi *Tân Biên* và Bắc Phái *Toàn Tập* là `壬梁紫左武` (**Tả Phụ Hóa Khoa**). Xem đúng cảnh báo có sẵn ở rule `VM-CC-062` (`vanmenh_rules.json`)!
3. **Can Mậu (`戊`) & Quý (`癸`):** Dù đa số bản in khớp nhau, phần chú giải kỹ thuật nên ghi rõ nguồn *"theo An Tứ Hóa Quyết — Tử Vi Đẩu Số Toàn Thư Q.2 (L1700–1704)"* để truy xuất được nguồn gốc.

---

## 5. Quy chuẩn chống pha tạp (Anti-Contamination Rules)

Khi `activeSilo === 'toan-thu'`, prompt và bộ lọc citation **bắt buộc** giữ ranh giới sạch với 2 trường phái còn lại:

| CẤM rò rỉ vào *Toàn Thư* | Thuộc về phái nào? | Quy tắc thay thế chuẩn *Toàn Thư* |
| :--- | :--- | :--- |
| Phân loại 4 nhóm **Vòng Thái Tuế** (`Tuế–Hổ–Phù`, `Tang–Tuế–Điếu`, `Đào–Không–Sát`, `Âm–Long–Trực`) như khung định tính lá số | Nam Phái (*Tân Biên* / Việt Nam) | Dùng **Cổ Cách Cục** + **Thập Nhị Thái Tuế / Bác Sỹ** chỉ ở vai trò phụ trợ lưu niên (`L148`, `L1720–1726`), không gọi "người thuộc tam hợp Tang Tuế Điếu". |
| Thuật ngữ riêng *Tân Biên* ("bản cung vượng địa gặp Tuần Triệt như...", phrasing `đắc cách` kiểu Việt Nam hóa) | Nam Phái (*Tân Biên*) | Trích nguyên tắc **Phú cổ + Nhập Miếu / Thất Hãm + Không Vong**; giữ nhãn độ sáng *Bình* thay vì *Lợi địa* (`discourseComposer.ts`). |
| Ký hiệu **`A / B / C / D`**, **`Sinh Niên A`**, **`Cung Can Phi Hóa`**, **`Tự Hóa Ly Tâm / Hướng Tâm`**, **`Chuyển Kỵ`**, **`Tượng Số`** | Bắc Phái Phi Tinh / Khâm Thiên | Chỉ dùng **Sinh Niên Tứ Hóa** (*Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ*) và **Đại Hạn / Lưu Niên** cổ pháp. |
| Gộp chung rule **`VM-ZZ60-*` (Trung Châu Phái — Vương Đình Chi)** như thể là nguyên văn *Toàn Thư* | *Trung Châu Phái* (60 tinh hệ, hiện đang xếp chung `silo: 'toan-thu'` trong KB) | **Ưu tiên `VM-TT-*` và `VM-TH-*` trước** (đồng bộ `siloRank` trong `expertSynthesis.ts:566`). Nếu dùng `VM-ZZ60-*`, bắt buộc gắn nguồn *"Trung Châu Phái · Vương Đình Chi"*, không ghi là *"Toàn Thư"*. |
| Trích dẫn rule `editorial_synthesis` (`VM-CC-*`, 66 rule) như cổ văn | Tổng hợp kỹ thuật nội bộ | Tách riêng vào nhóm *"Tổng hợp kỹ thuật"* (đã có `isVerifiedClassicalRule` vs `isEditorialSynthesisRule` tại `expertSynthesis.ts:392–404`). |

---

## 6. AI System Prompt Rubric & Data Mapping

Sẵn sàng tích hợp vào [`workers/vanmenh-ai/src/index.ts`](file:///e:/tuvi-master/vanmenh/workers/vanmenh-ai/src/index.ts) và `api/_lib/schoolMethodology.ts`.

### 6.1. Thống kê KB thực tế (`vanmenh_rules.json` — `silo: 'toan-thu'`)
- **Tổng số rule `toan-thu`:** `332` / `1863` rule toàn kho.
  - Theo tiền tố ID: **`VM-TT-*` (`218`)** · **`VM-TH-*` (`48`, *Chư Tinh Vấn Đáp Luận*)** · **`VM-ZZ60-*` (`60`, *Trung Châu 60 tinh hệ*)** · **`VM-CC-*` (`6`, *đối chiếu Tứ Hóa*)**.
  - Theo `classicalStatus`: **`verified`: `261`** · **`editorial_synthesis`: `66`** · **`disputed`: `5`** (`VM-TT-014, 028, 031, 032, 035`).
  - Theo `domain`: `menh` (`105`), `quan` (`29`), `tai` (`28`), `dien` (`21`), `thien_di` (`20`), `phuc` (`20`), `phu_the` (`19`), còn lại `huynh_de`/`tu_tuc`/`tat_ach`/`no_boc`/`phu_mau` (`18` mỗi cung).

### 6.2. Ánh xạ hàm & trường dữ liệu có sẵn trong repo

| Tầng dữ liệu | File / Hàm hiện có | Hành vi cần khóa cho `school = 'toan-thu'` |
| :--- | :--- | :--- |
| Phát hiện cách cục | `detectStructuredPatterns(activeSheet)` & `detectDinhTapCuc(activeSheet, birthYear)` (`expertSynthesis.ts:6–7, 1301–1302`) | Trả về `patterns` kèm `classicalSource`, `hanziOriginal`. Bổ sung cờ `isDisputed` cho 5 cách tranh luận (`VM-TT-014, 028, 031, 032, 035`). |
| Chọn trích dẫn | `collectClassicalCitations({ activeSilo: 'toan-thu', ... })` (`expertSynthesis.ts:515–615`) | Loại `nam-phai`; xếp hạng ưu tiên: `0 = VM-TT-*`, `1 = toan-thu khác (VM-TH-*)`, `2 = cross`, `3 = bazi`; tách `VM-ZZ60-*` đúng nguồn Trung Châu Phái. |
| Phân tách nguồn | `isVerifiedClassicalRule()` vs `isEditorialSynthesisRule()` (`expertSynthesis.ts:392–404`) | Chỉ gắn nhãn "Cổ thư xác thực" khi `classicalStatus === 'verified'` **và** có `hanziOriginal` hoặc `classicalQuoteVi`. |
| Chuẩn hóa an toàn | `ORGAN_DISEASE_CLAIM_RE` & `II11_CITATION_RE` (`expertSynthesis.ts:406–430`) | Chặn mọi luận đoán bệnh lý, tàn tật, yểu thọ, cờ bạc, đầu tư chắc thắng từ câu phú cổ. |
| Nhãn độ sáng | `discourseComposer.ts` (`silo === 'toan-thu' ? 'Bình' : 'Lợi địa'`) | Dùng thống nhất bộ nhãn cổ điển (`Miếu / Vượng / Đắc / Bình / Hãm`) và tên phái `"Tử Vi Đẩu Số Toàn Thư"`. |

### 6.3. Mẫu System Prompt Block cho `toan-thu` (copy-ready cho `workers/vanmenh-ai/src/index.ts`)

```text
TRƯỜNG PHÁI ĐANG KÍCH HOẠT: TỬ VI ĐẨU SỐ TOÀN THƯ (CỔ ĐIỂN — TRẦN ĐOÀN / LA HỒNG TIÊN)
QUY TẮC HỌC PHÁP BẮT BUỘC:
1. Trình tự luận: (a) Xét Cổ Cách Cục trong [DỮ LIỆU LÁ SỐ] (nếu có) và điều kiện thành/phá cách; (b) Đối chiếu sao tọa thủ + tam phương tứ chính + đối cung (thể–dụng) theo độ sáng Miếu/Vượng/Đắc/Bình/Hãm; (c) Xét Sinh Niên Tứ Hóa, Lộc Mã, Không Vong; (d) Nối sang Đại Hạn / Lưu Niên.
2. CHỐNG PHA TẠP: KHÔNG dùng hệ 4 nhóm Vòng Thái Tuế kiểu Nam Phái Việt Nam (Tuế-Hổ-Phù, Tang-Tuế-Điếu, Đào-Không-Sát, Âm-Long-Trực) làm khung chính. KHÔNG dùng thuật ngữ Bắc Phái Phi Tinh (Phi Hóa cung can, Tự Hóa ly/hướng tâm, A/B/C/D, Chuyển Kỵ).
3. TRÍCH DẪN PHÚ CỔ XÁC THỰC: Chỉ trích câu phú Hán tự / Hán-Việt có trong [CĂN CỨ ĐỐI CHIẾU TẤT ĐỊNH] (ưu tiên nguồn verified: Thái Vi Phú, Cốt Tủy Phú, Hình Tính Phú, Định Phú/Quý Cục). TUYỆT ĐỐI không tự bịa câu phú hoặc bịa tên cách cục. Nếu trích nguồn Trung Châu Phái (VM-ZZ60) phải ghi rõ tên phái, không gán cho Toàn Thư.
4. MINH BẠCH DỊ BẢN: Khi gặp tuổi Canh hoặc tuổi Nhâm có khác biệt Tứ Hóa giữa các ấn bản (ví dụ Nhâm: Toàn Thư Thiên Phủ Hóa Khoa vs Tân Biên Tả Phụ Hóa Khoa; Canh: Thái Âm vs Thiên Phủ Hóa Khoa), nêu ngắn gọn theo đúng [DỮ LIỆU LÁ SỐ], không khẳng định duy nhất một bản cổ thư.
5. VĂN PHONG HIỆN ĐẠI & KHÔNG ĐỊNH MỆNH:
   - Dịch mọi câu phú sang hành vi, lựa chọn, điểm mạnh và ma sát đời thường.
   - TUYỆT ĐỐI không dùng thang điểm /100, không phán yểu thọ/bệnh tật/hình ngục/đầu tư chắc thắng, không lặp lại định kiến giới tính cổ thư.
   - Luôn nêu rõ cả điều kiện "nhập cách" lẫn điều kiện "phá cách / chế hóa".
```

### 6.4. Checklist nghiệm thu khi cắm vào backend
- [ ] `schoolMethodology.ts` xuất config `toan-thu` gồm: `siloId`, `displayNameVi`, `forbiddenLexicon` (regex chặn `Phi Hóa`, `Tự Hóa`, `Tang–Tuế–Điếu`, `Tuế–Hổ–Phù`, `A/B/C/D`), `sihuaVariantNote` cho Can Canh & Can Nhâm.
- [ ] Không bao giờ render điểm `/100` hoặc câu phú chưa qua `isVerifiedClassicalRule`.
- [ ] Có test kiểm chứng **zero leakage**: khi hỏi cùng 1 lá số ở chế độ `toan-thu`, output AI không chứa từ khóa Bắc Phái/Vòng Thái Tuế Nam Phái và mọi câu Hán tự đều khớp nguồn trong `kbRuleMap`.
- [ ] Đánh dấu tác vụ dọn dữ liệu riêng: rà soát lại điều kiện `VM-TT-015` (Minh Châu Xuất Hải) và cân nhắc tách `silo` hoặc `subSchool: 'trung-chau'` cho 60 rule `VM-ZZ60-*` trong KB đợt sau.
