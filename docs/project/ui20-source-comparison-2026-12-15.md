# UI-20 · Bàn giao 2026-12-15

Trạng thái **todo**, lát cắt đầu `a229b73`, xuất phát từ `1b57ae7`. UI-20 chưa hoàn tất; QA-08 đã done. Nhánh `nguyenthanhthe/ui20-source-comparison`.

Đã thêm vào bài đọc nghề nghiệp một kiểm tra quan sát Bát Tự: chỉ khi có giờ, bài nghề Tử Vi có ghi nguồn đã rà, Chính Quan nằm ở tàng can đầu của tháng và Chính/Thiên Ấn lộ ở can năm/tháng/giờ. Hiển thị các yếu tố và trụ, dẫn phương pháp; không kết luận cách Quan–Ấn, thành bại, nghề nghiệp, đồng thuận hoặc bất đồng. Trường hợp khác hiện bỏ hẳn đoạn đối chiếu. Không có điểm hội tụ. Đây là quan sát có giới hạn, chưa phải hai nhận định độc lập để so sánh.

Đối chiếu nguồn địa phương `E:/tuvi-master/knowledge/public-domain-classics/markdown/zh_bazi_zi_ping_zhen_quan.md` dòng 98–102 và 108–110: lấy nguyệt lệnh làm trọng tâm, phối bốn trụ và xét thành bại, xung hình phá hại; không suy cách cục từ riêng việc thấy Quan và Ấn. `cat3b_bazi_classics.mjs` VM-BZ-121 chỉ kiểm thân vượng và có Chính Quan, thiếu điều kiện của đoạn `zh_bazi_yuan_hai_zi_ping.md:506–511`; không dùng lời khuyên của quy tắc. `cat3c` là tổng hợp theo mùa, không xác lập điều kiện trên. `specs/axioms/bazi.json` khai báo tàng can theo chi; `api/_lib/bundle.ts` map `stemTenGod` và `hiddenStems` vào payload; thứ tự và trọng số tàng can không chứng minh cách cục. Chưa kiểm chứng ví dụ khớp thật hoặc toàn bộ Tân Biên.

Kiểm thử: 21/21 test tập trung (8 test mới, 13 test UI-18); 8/8 test mới chạy sau commit. L1 và L2 UI pass trên cây có thay đổi trước commit, L2 gồm validate compiled, UI liên quan và typecheck. Build và kiểm tra bundle pass. Chromium 4/4 ca payload tổng hợp qua form trên 1440/390; thêm pilot 6/6 lượt (hai hồ sơ và một ngày-only trên hai viewport). Hour-integrity pass: 8 trường hợp giờ/nhãn trên hai viewport và luồng ba bỏ qua trên mỗi viewport. Audit studio pass bốn viewport: 0 Axe critical/serious và 0 tràn ngang. Không chạy test:guardrails, production, push hoặc deploy.

Còn thiếu: tìm và kiểm chứng fixture Bát Tự thực có thể xác lập đủ điều kiện nguồn cho nhận định cụ thể; kiểm đúng thứ tự tàng can trong solver, đối chiếu nguồn và điều kiện phá cách; kết nối nhận định thật vào bài đọc cùng căn cứ Tử Vi, phân loại phạm vi bổ sung và bất đồng cùng câu hỏi, test độc lập hai hệ và các trường hợp bất đồng. Lát cắt tình cảm, kiểm tra placeholder ngày-only trong browser và phạm vi Tân Biên rộng hơn vẫn chưa làm. Không đánh dấu done. Cần kiểm tra lại candidate theo commit khi tiếp tục.

## Batch tiếp theo · payload tính thật

Ứng viên `e973dcde29343719d8fe3f6f215371b0da60cd7f`. Hồ sơ tổng hợp nam, Hà Nội, dương lịch 04/06/1994 04:00, Nam Phái: endpoint nguyên vẹn trả Quan Lộc tại Mùi, Thiên Tướng Đắc đơn thủ; trụ tháng Kỷ Tỵ có Bính là tàng can đầu (60%, Chính Quan so với nhật chủ Tân), Kỷ trên can tháng là Thiên Ấn. Tử Vi dùng nhánh đã rà của Tân Biên II 3.11/8.11; Bát Tự chỉ nêu hai dữ kiện và phương pháp, không đưa kết luận nghề nghiệp hoặc quyết định đồng thuận/bất đồng. Không suy Phu Thê. Trường hợp không khớp giờ bỏ hẳn đoạn so sánh, thay cho lời báo lặp của bản đầu.

Đã kiểm thứ tự: `sovana-east/src/bazi.rs` tại checkout Sovana `dcfdcfb`, hàm `mk_hidden` duyệt nguyên thứ tự `hidden_stems_by_branch`; API `mapBaziPillar` giữ thứ tự. Checkout nguồn không tự chứng minh binary đóng gói cùng revision: đã đối chiếu trực tiếp 12/12 chi tháng từ endpoint với bảng `node_modules/sovana-geo-time/data/specs/axioms/bazi.json` đang được đóng gói và xác nhận bảng này bằng `specs/axioms/bazi.json`. Mẫu Tỵ là Bính/Canh/Mậu 60/30/10. Phạm vi kiểm là 12 mẫu chi tháng, không phải mọi ngày/điều kiện.

Tử Bình Chân Thuyên, Luận dụng thần dòng 98–102, yêu cầu lấy nguyệt lệnh và phối bốn trụ; Luận dụng thần thành bại cứu ứng dòng 108 nêu Quan gặp Tài/Ấn và không hình xung phá hại mới thành cách. Chưa xác minh đầy đủ phép chọn cách, ảnh hưởng phối hợp và điều kiện phá cách của hồ sơ theo phương pháp nguồn; vì vậy không khẳng định kết luận nghề nghiệp Bát Tự. Việc có hai yếu tố không tự chứng minh đồng thuận. Không dùng số liệu của cuộc kiểm kê Tân Biên riêng đang chạy.

Kiểm tra trên code `e973dcd`: 21/21 test đơn vị; Chromium qua endpoint không can thiệp: 2/2 lượt khớp và 2/2 lượt đối chứng khác, 6/6 lượt ngày-only với giờ request 0/8/23 qua hai viewport cho cùng bài, 12/12 thứ tự tàng can. Fixture chặn/sửa payload 4/4 lượt kiểm dây nối, không coi là chứng minh lá số. L1/L2 UI pass trên cùng nội dung trước khi amend test; build, kiểm tra bảo mật bundle và audit bốn viewport pass (0 Axe critical/serious, 0 tràn). Hour-integrity pass 8 lượt giờ/nhãn và ba bỏ qua tại hai viewport. Không chạy test:guardrails.

Còn thiếu: một nhận định Bát Tự độc lập thực sự trả lời cùng câu hỏi nghề nghiệp với điều kiện nguồn được kiểm đủ, dữ liệu có thể chứng minh điều kiện đó; thử bất đồng thật và phạm vi bổ sung có căn cứ; lát cắt tình cảm. UI-20 vẫn todo.

Preview 4185 vô tình dùng chung dist trong lúc build và đã được khôi phục từ worktree `ui20-previous-preview` ở `050939a`; candidate mới tại http://127.0.0.1:4186/vi/east. Dashboard dùng `pnpm run project:live --port 4383`, kiểm riêng `/api/snapshot` HTTP 200 tại http://127.0.0.1:4383/.

Lô tiếp theo về độ phủ nguồn Tân Biên, ma trận locator và nhánh Hóa Kỵ: [bằng chứng](tan-bien-coverage-2026-12-15.md). Đây chưa hoàn tất việc đối chiếu Tử Vi–Bát Tự.

Lô ba sao tiếp theo: [bằng chứng và ma trận chi tiết](tan-bien-focus-review-2026-12-15.md). Việc xem nguồn không đồng nghĩa đã kiểm thử toàn bộ lời luận.

Lô II.8 / II.14: [bốn câu theo vị trí, kiểm tra provenance và tiền đề Bát Tự còn thiếu](tan-bien-quan-phu-batch-2026-12-15.md). UI-20 vẫn chưa hoàn tất.

Lô kiểm kê 102 locator II.8 / II.14 và bốn điều kiện mới: [phạm vi, đối chứng và hàng đợi](tan-bien-8-14-audit-2026-12-15.md). UI-20 vẫn todo; không coi phép kiểm kê tĩnh là bằng chứng runtime.

Lô tiếp theo: [vùng PDF III 3.2.16–18, tiền đề cách cục Bát Tự và ba nhánh II.8/14](ui20-source-blockers-batch3-2026-12-15.md). Chưa có scan gốc hay đối chiếu nghề độc lập đủ điều kiện.

Chỉ đạo luận liên tục mặc định: [bản đồ engine, kiểm thử offline và các khoảng trống](ui20-continuous-reading-offline-2026-12-15.md). Không mở server tới khi hoàn thiện.

Batch 4 II.8/II.14 (offline, `ea816e5`): [sáu điều kiện nguồn, phân biệt nghề/tình và blocker](tan-bien-8-14-batch4-2026-12-15.md). Còn 39 locator chưa xác minh tích hợp; UI-20 vẫn todo.

## Bản thân · lát Phúc Đức offline

Nguồn: Tân Biên phần II mục 6.1.1, văn bản địa phương dòng 7999–8011: phân biệt Tử Vi đồng cung Thiên Phủ, Thất Sát hoặc Phá Quân. Ba câu ứng dụng lấy diễn ý sẵn có từ `shared/pairReadings.ts`, không phải trích nguyên văn, không dự báo chắc chắn. Chỉ dùng cặp chính tinh cư trực tiếp, đúng chi; bỏ khi thiếu giờ, phái khác, che invariant, vô chính diệu, Tuần/Triệt, Kình Dương hoặc Hóa Kỵ. Chưa bao phủ Mệnh và Thân.

Bằng chứng phân tầng: nguồn là đoạn sách nêu trên; test tạo lá số tổng hợp 15 mỗi tháng năm 1995, 12 giờ chi tại Hà Nội bằng `computeServerChartBundle` sau khi nạp WASM, tìm hai lời luận khác nhau và render cả hai bằng DOM jsdom, kiểm tra nguồn trong DOM. Trường hợp mất giờ và sao mượn được biến đổi từ bundle sinh thật để kiểm nhánh âm; đó là kiểm điều kiện, không phải lá số độc lập. Không dùng browser hay server. Còn thiếu xác minh toàn diện điều kiện hội hợp và các nhánh Mệnh/Thân/Phúc Đức khác.

II.8.29 Thất Sát và Hóa Quyền vẫn chỉ được thử bằng fixture tự gắn sao; chưa chứng minh WASM sinh được hoặc không thể sinh được tổ hợp này, chưa có bằng chứng WASM/DOM cho mục đó.

## Tài–Điền · hai điều kiện offline

| Nguồn đã đối chiếu | Điều kiện thực thi | Diễn ý |
| --- | --- | --- |
| Tân Biên II.7.22, dòng 9571 | Lộc Tồn cư trực tiếp Điền Trạch | Nhà đất tự gây dựng được nhấn mạnh hơn phần thừa kế. |
| Tân Biên II.12.24, dòng 12295 | Thiên Mã cư trực tiếp Tài Bạch | Gắn việc tạo thu nhập với phương xa, không bảo đảm thu nhập. |

Cả hai chỉ áp dụng Nam Phái, có giờ, không che invariant; bỏ khi có Tuần/Triệt, Kình Dương hoặc Hóa Kỵ tại cung. Chỉ sao cư trực tiếp được tính, không dùng sao mượn. Nguồn dự phòng II.7.33 và II.12.39 chưa triển khai, chưa kiểm chứng các tiền đề bổ sung.

Bằng chứng WASM/DOM: `wealth-source-wasm.test.ts` tính các đầu vào tổng hợp 15 mỗi tháng năm 1995, giờ chẵn, Hà Nội, đến khi tìm được mẫu dương cho mỗi điều kiện; hai nội dung và locator tương ứng hiện trong DOM jsdom. Cận sai dùng **bundle biến đổi từ mẫu tính thật**: chuyển sao sang cung khác, chỉ để sao mượn, thêm Tuần, và xóa giờ; không coi các bundle biến đổi là lá số engine sinh. Test này và `continuous-reading.test.tsx` đạt 4/4; typecheck web đạt. Không dùng browser, server hay network.

## Batch 4 · Quan Lộc–Phu Thê qua WASM và DOM

Các đầu vào đều tổng hợp, nam, Hà Nội, Nam Phái, giờ dân sự, ngày dương lịch năm 1995; bundle nguyên vẹn từ `computeServerChartBundle` sau nạp WASM, render jsdom tại bản đọc mặc định:

- II.8.12: 15/03 12:00, Thiên Lương đơn thủ Quan Lộc Sửu; câu gợi hướng y dược, sư phạm hoặc buôn bán, không dự báo nghề.
- II.14.3: 15/06 02:00, Thiên Đồng đơn thủ Phu Thê Mão; câu nguồn về chậm kết hôn, không dự báo thời điểm hay kết cục.
- II.14.25: 15/01 02:00, Thái Tuế Phu Thê Tuất; câu nguồn về xích mích, không quyết định kết cục quan hệ.

`batch4-wasm-dom.test.ts` kiểm tra câu và locator trong thẻ đúng; cận sai dùng bundle biến đổi: chuyển sao sang cung khác và chỉ để sao mượn, thêm Triệt, hoặc xóa giờ. Test batch4, kiểm thử fixture nguồn và continuous reading đạt 30/30; typecheck web đạt. II.8.29 vẫn fixture-only; II.14.8 chưa được xác nhận WASM/DOM ở lô này. Chưa thực hiện đối chiếu hai hệ có tín hiệu khác nhau.

## Đối chiếu nghề · hai mẫu WASM offline

Hai đầu vào tổng hợp nam, Hà Nội, Nam Phái, giờ dân sự; bundle nguyên vẹn nạp WASM và render jsdom. Ngày 04/06/1994 04:00: Tử Vi Thiên Tướng Quan Lộc Mùi nhấn khả năng đảm nhiệm nhiều mặt; Bát Tự tháng Kỷ Tỵ có Bính Chính Quan ở tàng can đầu và Kỷ Thiên Ấn lộ. Đây là quan sát, chưa đủ kết luận Chính Quan cách, cách Quan–Ấn, hay đồng thuận. Ngày 15/03/1995 12:00: Tử Vi Thiên Lương Quan Lộc Sửu gợi y dược/sư phạm/buôn bán; Bát Tự tháng Kỷ Mão có Ất Tỷ Kiên là tàng can đầu, không khớp điều kiện quan sát Quan–Ấn; chỉ hiện dữ kiện tháng và nói chưa đủ luận nghề.

Điều kiện phương pháp giữ theo Tử Bình Chân Thuyên Luận dụng thần và Luận dụng thần thành bại cứu ứng: phối bốn trụ và xét phá cách. Không có kết luận Bát Tự nghề độc lập đủ điều kiện, vì vậy chưa chứng minh hai hệ bất đồng. Cận sai thay nhãn tàng can và xóa giờ là bundle biến đổi, không phải mẫu engine độc lập. `career-comparison-wasm`, `career-source-comparison`, `bazi-comparison-boundary` đạt 12/12; typecheck web đạt. Không chạy browser, server, network hay guardrails.

## Đối chiếu tình cảm · hai mẫu WASM offline

Nguồn Tử Vi II.14.25 và II.14.3 như batch 4; ghi chú `ui20-source-blockers-batch3-2026-12-15.md` dẫn Tử Bình Chân Thuyên 98–108 về nguyệt lệnh và phối bốn trụ, đồng thời cảnh báo interaction catalog rỗng không chứng minh không có phá cách. Đây là căn cứ giới hạn phương pháp, không phải chứng minh một quy tắc luận hôn nhân từ nhật chi hay một tương tác. Đoạn mới chỉ trình bày chi ngày, trụ tháng và các tương tác chi ngày có tên ánh xạ được mà bundle ghi nhận; không khẳng định danh sách đầy đủ hay suy kết cục.

Hai đầu vào tổng hợp nam, Hà Nội, Nam Phái, giờ dân sự, được engine tính sau nạp WASM và render jsdom: 15/01/1995 02:00, Phu Thê có Thái Tuế, nhật chi Ngọ, tháng Đinh Sửu, có bán tam hợp năm–ngày và lục hại tháng–ngày/ngày–giờ; 15/06/1995 02:00, Phu Thê Thiên Đồng Mão, nhật chi Sửu, tháng Nhâm Ngọ, có lục hại tháng–ngày. Cả hai chỉ nêu dữ kiện và chưa đủ luận riêng về quan hệ; không xác nhận đồng thuận/bất đồng giữa hai hệ.

`relationship-comparison-wasm`, `bazi-comparison-boundary`, `continuous-reading` đạt 7/7; typecheck web đạt. Thiếu giờ và thiếu catalog là các bundle biến đổi, không phải mẫu tính độc lập. Không chạy browser, server, network hoặc guardrails.

## Bản thân · Mệnh và Thân offline

Đối chiếu Tân Biên II.4.1.1 dòng 2549–2557: từ 30 tuổi nguồn xét Thân nhưng vẫn chú ý Mệnh; II.4.2.3 dòng 3293–3307: Thiên Đồng miếu/vượng/đắc gắn khoan hòa và thay đổi ý kiến; II.4.2.6 dòng 4064–4072: Thiên Cơ miếu/vượng/đắc gắn mưu trí, quyền biến. Diễn ý ứng dụng không dự báo cuộc đời. Chỉ xét một chính tinh cư trực tiếp tại Mệnh có độ sáng tương ứng; chặn sao mượn, Tuần/Triệt, Kình/Kỵ, thiếu giờ và phái khác. Vị trí Thân lấy từ `isThan` và `thanBranch` cùng khớp; câu chỉ xác định cung cần xem thêm, không tự suy tính chất cung. II.17 dòng 14380–14433 đòi hỏi tổ hợp, hội hợp và điều kiện rộng hơn; không gán cách cục từ dữ liệu đơn lẻ.

WASM → jsdom: hai đầu vào tổng hợp nam, Hà Nội, Nam Phái, giờ dân sự, năm 1995: 15/01 16:00 có Thiên Cơ Mệnh và Thân Quan Lộc; 15/03 08:00 có Thiên Đồng Mệnh và Thân Tài Bạch. Hai câu Mệnh khác nhau, hai câu Thân nêu đúng vị trí. Sao mượn, thêm Triệt, thiếu giờ là bundle biến đổi, không phải lá số độc lập. Test `menh-than-wasm`, `self-source-wasm`, `continuous-reading` đạt 5/5; typecheck web đạt. Chưa chứng minh hai lá số cùng cấu hình Mệnh nhưng khác Thân, chưa luận các tổ hợp II.17.

## Đọc theo ngày · giới hạn giờ chưa biết

`api/_lib/invariantSanitizer.ts` chuẩn hóa UNKNOWN/TIME_WINDOW về 12:00 nội bộ; `readingHour.ts` dùng mốc đó để tính, không chứng minh các trụ ổn định theo toàn bộ giờ sinh. Bản đọc nay hiển thị can–chi và hình ảnh hành của ba mốc như tham khảo, nói rõ 12:00 không phải giờ sinh, và cảnh báo ranh tiết khí và ngày Tý muộn. Không luận cung hay tính cách từ dữ kiện này.

WASM → jsdom với đầu vào tổng hợp Hà Nội: 15/06/1990 tham khảo Canh Ngọ / Nhâm Ngọ / Tân Hợi; 07/08/2024 tham khảo Giáp Thìn / Nhâm Thân / Quý Mão. Với cùng ngày UNKNOWN, các giá trị giờ đầu vào 0, 8, 23 cho cùng ba mốc vì chuẩn hóa, không phải kiểm chứng bất biến. Đối chứng giờ xác định: 15/06/1990 lúc 00:30 và 12:00 trùng ba trụ, còn 23:30 đổi trụ ngày thành Nhâm Tý với chính sách Tý muộn; 07/08/2024 07:05 có tháng Tân Mùi, 07:30 có tháng Nhâm Thân. Chỉ chứng minh các thời điểm cụ thể đã thử. DOM giữ hai nút giờ sinh và Bát Tự, không hiện thẻ nghề hay Mệnh–Thân; `date-only-wasm` và `continuous-reading` đạt 4/4, typecheck web đạt.

## Thiên Mã · hai cung trong bản đọc

Không tìm thấy trong phạm vi kiểm tra lô này quy tắc vận hạn đủ căn cứ để diễn giải từ riêng `luuNienSummary` và vị trí cung; phần Theo năm vẫn chỉ nêu vị trí, chưa khẳng định diễn biến. Lát thay thế dùng hai điều kiện từ điển đã đối chiếu nguồn tại `tan-bien-quan-phu-batch-2026-12-15.md`: Tân Biên II.8.22 dòng 10337–10342, Thiên Mã cư Quan Lộc nói đến công việc di chuyển; II.14.24 dòng 13631–13634, Thiên Mã cư Phu Thê nói về gặp gỡ nơi xa. Chỉ xét cư trực tiếp, bỏ khi thiếu giờ, khác phái, Tuần/Triệt, Kình hoặc Kỵ; các chặn này là giới hạn UI, không gán cho sách.

WASM → jsdom: nam tổng hợp, Hà Nội, 15/02/1995 02:00 có Thiên Mã Quan Lộc Tỵ, 14:00 có Thiên Mã Phu Thê Tỵ; kiểm câu và nguồn ở đúng thẻ. Đối chứng chuyển sao sang cung khác và sao mượn, thêm Triệt, thiếu giờ là bundle biến đổi. `thien-ma-palaces-wasm` và `batch4-wasm-dom` đạt 2/2, typecheck web đạt. Không kết luận nghề hay địa điểm gặp, không thay provider.

## Theo năm · phạm vi đại hạn và tiểu hạn

Nguồn Tân Biên phần III.1.1–1.2, bản văn địa phương dòng 15108–15145: xét hạn theo phạm vi cung nhập hạn; ví dụ Quan Lộc gắn công việc. III.2.1 phân biệt đại hạn và tiểu hạn, không dùng nhận định tốt/xấu. API `bundle.ts` chuyển trực tiếp `activeDaiHanPalaceBranch` và `tieuHanPalaceBranch` từ engine; UI bỏ đoạn khi thiếu giờ, che dữ liệu, thiếu đại hạn hoặc không tìm được cung, không thay bằng cung Mệnh. Khi hai cung trùng, chỉ nói cùng phạm vi ở hai tầng; không nói tác động mạnh hơn.

WASM → jsdom, cùng đầu vào tổng hợp nam 15/02/1995 02:00 Hà Nội, Nam Phái: năm 2023 đại hạn Phu Thê, tiểu hạn Quan Lộc (công việc); năm 2029 hai hạn cùng Phu Thê. Test đối chiếu cung đại hạn với chu kỳ hiện hành của bundle; UNKNOWN là mẫu engine riêng, các trường thiếu hoặc sai là bundle biến đổi. Hai tệp test `annual-scope-wasm` và `continuous-reading` đạt 4/4; typecheck web đạt. Đây là phạm vi xem, không dự đoán sự kiện, chấm điểm hay kết luận tốt/xấu.

Sau `96d488b`, sửa hai expectation trong `plain-reading-studio-v2` theo nút “Kiểm tra giờ sinh”, giữ callback và các kiểm tra ẩn thẻ/thiếu dữ liệu; bỏ import `within` không dùng trong test Theo năm để typecheck đạt. Nhóm offline được yêu cầu gồm 13 tệp (9 tệp WASM, Studio v2, Thiên Tướng, hour-source-check và hopban-hour-source) đạt 45/45; test Theo năm chạy riêng sau sửa import đạt 1/1; typecheck web đạt. Không chạy browser, server, network, guardrails hoặc toàn bộ bộ test sản phẩm; kết quả chỉ áp dụng cho nhóm này.
