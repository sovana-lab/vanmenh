/**
 * Category 5: Chu Dịch Lục Hào Động Tĩnh & Ứng Kỳ (`silo: "liuyao"`, 32 Rules)
 * 100% Clean-Room Scholarly Synthesis from Public-Domain Classics:
 * - Tăng San Bốc Dịch (Dã Hạc Lão Nhân)
 * - Bốc Phệ Chính Tông (Vương Hồng Tự)
 * - Hoàng Kim Sách (Lưu Bá Ôn)
 */

export function buildCat5LiuyaoRules() {
  const raw = [
    // ── 1. Tổng Quan Động - Tĩnh & Thế - Ứng Sinh Khắc (8 rules) ──────────
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'TRUNG',
      when: { op: 'liuyao_has_moving', value: false },
      claimVi: '[Lục Hào · Quẻ Tĩnh] Lục hào an tĩnh không phát động: cục diện hiện tại giữ nguyên trạng thái ổn định, kết quả phụ thuộc trực tiếp vào vượng suy của hào Thế trước Nhật Nguyệt.',
      actionableAdviceVi: 'Không nên cưỡng cầu thay đổi đột ngột lúc này; hãy củng cố nội lực sẵn có và quan sát đúng thời điểm giao tiết.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Chương Động Tĩnh Sinh Khắc',
    },
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'TRUNG',
      when: { op: 'liuyao_has_moving', value: true },
      claimVi: '[Lục Hào · Quẻ Động] Trong quẻ có hào phát động ("Thần cơ triệu ư động"): sự việc đang chuyển dịch sang pha mới, hướng biến của hào động quyết định kết cục cuối cùng.',
      actionableAdviceVi: 'Tập trung nguồn lực vào mắt xích đang biến chuyển mạnh nhất thay vì dàn trải theo quán tính cũ.',
      classicalSource: 'Hoàng Kim Sách · Tổng Đoạn Thiên Khải (Động Tĩnh Chi Cơ)',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'liuyao_the_ung_relation', relation: 'UNG_SINH_THE' },
      claimVi: '[Lục Hào · Ứng Sinh Thế] Hào Ứng tương sinh hào Thế: đối tác, khách hàng hoặc hoàn cảnh bên ngoài chủ động thuận chiều nâng đỡ cho mục tiêu của đương số.',
      actionableAdviceVi: 'Mạnh dạn mở lời đề xuất hợp tác, đàm phán ký kết vì thiện chí từ phía đối phương đang ở mức thuận lợi.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Luận Thế Ứng Tương Sinh',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'TRUNG',
      when: { op: 'liuyao_the_ung_relation', relation: 'THE_SINH_UNG' },
      claimVi: '[Lục Hào · Thế Sinh Ứng] Hào Thế sinh xuất cho hào Ứng: bản thân phải chủ động bỏ công sức, chi phí hoặc nhượng bộ trước để vun đắp mối quan hệ hay dự án.',
      actionableAdviceVi: 'Tính toán rõ biên lợi nhuận và giới hạn đầu tư ban đầu để tránh hao tổn nguồn lực một chiều.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Thế Sinh Ứng Tiết Khí Luận',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'HUNG',
      when: { op: 'liuyao_the_ung_relation', relation: 'UNG_KHAC_THE' },
      claimVi: '[Lục Hào · Ứng Khắc Thế] Hào Ứng khắc chế hào Thế: phía đối tác, thị trường hoặc điều kiện khách quan đang đặt ra rào cản và áp lực kiểm soát đối với mình.',
      actionableAdviceVi: 'Giữ thế phòng thủ chặt chẽ về điều khoản pháp lý, không vội nhượng bộ nguyên tắc cốt lõi khi vị thế đàm phán chưa cân bằng.',
      classicalSource: 'Bốc Phệ Chính Tông · Thập Bát Vấn Đáp (Ứng Khắc Thế)',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: { op: 'liuyao_the_ung_relation', relation: 'THE_KHAC_UNG' },
      claimVi: '[Lục Hào · Thế Khắc Ứng] Hào Thế khắc được hào Ứng: quyền chủ động điều phối và khả năng làm chủ bài toán nằm trong tầm kiểm soát thực tế của đương số.',
      actionableAdviceVi: 'Tiến hành thực thi dứt khoát theo lộ trình đã định, song giữ thái độ lịch thiệp để đối tác tâm phục.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Thế Khắc Ứng Chủ Động Luận',
    },
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'CAT',
      when: { op: 'liuyao_the_ung_relation', relation: 'TY_HOA' },
      claimVi: '[Lục Hào · Thế Ứng Tỷ Hòa] Hào Thế và hào Ứng đồng hành ngũ hành: đôi bên ngang sức đồng lòng, dễ tìm được tiếng nói chung trên cơ sở bình đẳng.',
      actionableAdviceVi: 'Phân định rõ vai trò chuyên trách của từng bên để tránh chồng chéo thẩm quyền khi cùng chung chí hướng.',
      classicalSource: 'Bốc Phệ Chính Tông · Thế Ứng Tỷ Hòa Luận',
    },
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'CAT',
      when: { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
      claimVi: '[Lục Hào · Thế Vượng Tướng] Hào Thế đắc lệnh Vượng/Tướng theo Nguyệt Kiến: nội lực bản thân, vị thế chuẩn bị và thời cơ đương lệnh đều đang sung sức.',
      actionableAdviceVi: 'Tận dụng giai đoạn phong độ cao này để giải quyết dứt điểm những quyết định chiến lược quan trọng nhất.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Nguyệt Tướng Chương',
    },

    // ── 2. Vượng Hưu, Tuần Không & Nguyệt Phá (8 rules) ───────────────────
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_state_flag', flag: 'theHuuTu' },
      claimVi: '[Lục Hào · Thế Hưu Tù] Hào Thế rơi vào thế Hưu/Tù thất lệnh: sức lực hiện thời hoặc nguồn vốn dự phòng chưa đủ dày để phát động chiến dịch lớn.',
      actionableAdviceVi: 'Ưu tiên bồi dưỡng nội lực, chuẩn bị thêm hồ sơ dữ liệu và đợi tiết khí kế tiếp thuận hành mới xuất phát.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Tứ Thời Vượng Tướng Chương',
    },
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'TRUNG',
      when: { op: 'liuyao_state_flag', flag: 'theTuanKhong' },
      claimVi: '[Lục Hào · Thế Lâm Tuần Không] Hào Thế lâm Tuần Không: tâm ý đương số còn đang phân vân chưa quyết hẳn, hoặc điều kiện thực thi cần đợi ngày Xuất Không mới thành hình.',
      actionableAdviceVi: 'Xác định lại cam kết thực sự của bản thân; về mặt ứng kỳ, các cột mốc thường mở khóa khi qua hết tuần Giáp hiện tại.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Tuần Không Chương',
    },
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'HUNG',
      when: { op: 'liuyao_state_flag', flag: 'ungTuanKhong' },
      claimVi: '[Lục Hào · Ứng Lâm Tuần Không] Hào Ứng rơi vào Tuần Không: lời hứa của đối tác hoặc thông tin từ phía bên kia chưa có thực chất bảo chứng ngay lúc này.',
      actionableAdviceVi: 'Kiểm chứng năng lực thực thi bằng đặt cọc hoặc văn bản ràng buộc cụ thể trước khi giải ngân nguồn lực.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Luận Ứng Không Bất Thực',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'HUNG',
      when: { op: 'liuyao_state_flag', flag: 'theNguyetPha' },
      claimVi: '[Lục Hào · Thế Phùng Nguyệt Phá] Hào Thế bị Nguyệt Kiến xung phá: kế hoạch trong tháng hiện tại chịu sức ép hao tổn từ bối cảnh vĩ mô, cần đợi xuất nguyệt hoặc ngày Hợp để hàn gắn.',
      actionableAdviceVi: 'Tạm hoãn ký kết mạo hiểm ngay trong tháng xung; dùng thời gian này gia cố lỗ hổng vận hành.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Nguyệt Phá Chương',
    },
    {
      stratum: 1,
      domain: 'thien_di',
      polarity: 'HUNG',
      when: { op: 'liuyao_state_flag', flag: 'ungNguyetPha' },
      claimVi: '[Lục Hào · Ứng Phùng Nguyệt Phá] Hào Ứng bị Nguyệt Phá: địa điểm dự định đến hoặc tổ chức đối tác đang có xáo trộn nội bộ chưa ổn định.',
      actionableAdviceVi: 'Chuẩn bị phương án đối tác thay thế (Plan B) và kiểm tra kỹ tình hình thực địa trước khi dịch chuyển.',
      classicalSource: 'Bốc Phệ Chính Tông · Nguyệt Phá Luận',
    },
    {
      stratum: 1,
      domain: 'thien_di',
      polarity: 'CAT',
      when: { op: 'liuyao_state_flag', flag: 'theDong' },
      claimVi: '[Lục Hào · Hào Thế Phát Động] Hào Thế tự động biến: chính bản thân đương số chủ động xoay chuyển cục diện, thay đổi chiến thuật hoặc dịch chuyển vị trí.',
      actionableAdviceVi: 'Đảm bảo bước chuyển mình có đích đến rõ ràng (xem kỹ hào biến sinh hay khắc hào Thế).',
      classicalSource: 'Hoàng Kim Sách · Thế Động Tự Biến Luận',
    },
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'TRUNG',
      when: { op: 'liuyao_state_flag', flag: 'ungDong' },
      claimVi: '[Lục Hào · Hào Ứng Phát Động] Hào Ứng phát động: phía đối tác, thị trường hoặc môi trường bên ngoài đang có sự điều chỉnh kế hoạch hoặc thay đổi điều khoản.',
      actionableAdviceVi: 'Theo dõi sát động thái mới của đối tác để cập nhật phương án đàm phán kịp thời.',
      classicalSource: 'Hoàng Kim Sách · Ứng Động Tha Biến Luận',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'liuyao_state_flag', flag: 'hoaTienThan' },
      claimVi: '[Lục Hào · Động Hóa Tiến Thần] Hào động hóa Tiến Thần (Hợi→Tý, Dần→Mão, Tỵ→Ngọ, Thân→Dậu, Sửu→Thìn, Thìn→Mùi, Mùi→Tuất): khí thế sự việc đang đà tăng trưởng mạnh dần lên.',
      actionableAdviceVi: 'Bền bỉ đẩy mạnh tiến độ theo lộ trình hiện tại vì xu hướng tích lũy đang mở rộng thuận chiều.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Tiến Thần Thoái Thần Chương',
    },

    // ── 3. Hóa Thoái, Hồi Đầu Sinh/Khắc & Tổ Hợp Chuyên Sâu (16 rules) ───
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'TRUNG',
      when: { op: 'liuyao_state_flag', flag: 'hoaThoaiThan' },
      claimVi: '[Lục Hào · Động Hóa Thoái Thần] Hào động hóa Thoái Thần (Tý→Hợi, Mão→Dần, Ngọ→Tỵ, Dậu→Thân...): xung lực ban đầu có xu hướng giảm nhiệt hoặc chủ động thu hẹp quy mô.',
      actionableAdviceVi: 'Nếu là rủi ro/tranh chấp thì hóa Thoái là tin mừng giảm nhẹ; nếu là dự án mới thì cần bổ sung động lực duy trì.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Tiến Thần Thoái Thần Chương',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: { op: 'liuyao_state_flag', flag: 'hoaHoiDauSinh' },
      claimVi: '[Lục Hào · Động Hóa Hồi Đầu Sinh] Hào động biến ra hào quay lại tương sinh chính nó: cơ chế tự tái tạo nguồn lực bền vững, càng triển khai càng được tiếp sức.',
      actionableAdviceVi: 'Tự tin đầu tư dài hạn vào phương án này vì mô hình có khả năng tự nuôi sống dòng tiền/giá trị.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Động Biến Sinh Khắc Chương',
    },
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'HUNG',
      when: { op: 'liuyao_state_flag', flag: 'hoaHoiDauKhac' },
      claimVi: '[Lục Hào · Động Hóa Hồi Đầu Khắc] Hào động biến ra hào quay lại khắc chính nó: cảnh báo sự tự mâu thuẫn nội tại hoặc quyết định nửa chừng tự triệt tiêu kết quả ban đầu.',
      actionableAdviceVi: 'Rà soát lại tính nhất quán của kế hoạch trước khi bấm nút thực thi để tránh tự gây thiệt hại giữa đường.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Hồi Đầu Khắc Luận',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
          { op: 'liuyao_the_ung_relation', relation: 'UNG_SINH_THE' },
        ],
      },
      claimVi: '[Lục Hào · Thế Vượng Ứng Sinh] Thượng cát cách trong Bốc Dịch: bản thân vững vàng đắc thời lại được đối tác/thị trường nhiệt thành hậu thuẫn.',
      actionableAdviceVi: 'Đây là thời điểm vàng để ký kết hợp tác chiến lược, ra mắt sản phẩm hoặc mở rộng quy mô.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Dụng Thần Thế Ứng Hợp Tham',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theHuuTu' },
          { op: 'liuyao_the_ung_relation', relation: 'UNG_KHAC_THE' },
        ],
      },
      claimVi: '[Lục Hào · Thế Suy Ứng Khắc] Nội lực đang hưu tù lại chịu áp lực khắc chế từ ngoại cảnh: tuyệt đối kỵ mạo hiểm đối đầu hay dốc cạn vốn lúc này.',
      actionableAdviceVi: 'Áp dụng chiến lược "ẩn nhẫn dưỡng thời", thu gọn đầu mối rủi ro và tìm cố vấn chuyên môn bảo vệ.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Kỵ Thần Đương Quyền Chương',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theTuanKhong' },
          { op: 'liuyao_state_flag', flag: 'theDong' },
        ],
      },
      claimVi: '[Lục Hào · Động Không Bất Không] Hào Thế tuy lâm Tuần Không nhưng phát động ("Vượng không, động không xuất không tắc ứng"): không phải hư không mà chỉ chờ đúng ngày Xuất Không để bùng phát.',
      actionableAdviceVi: 'Hoàn tất mọi khâu chuẩn bị ngay trong tuần hiện tại để sẵn sàng đón nhịp thành tựu ngay khi bước sang tuần can chi mới.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Không Vong Ứng Kỳ Chương',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theNguyetPha' },
          { op: 'liuyao_state_flag', flag: 'theDong' },
        ],
      },
      claimVi: '[Lục Hào · Phá Nhi Phùng Động] Hào Thế Nguyệt Phá nhưng phát động: tuy hiện tại vướng trở lực lớn nhưng vẫn còn cơ chuyển mình khi sang tháng mới hoặc gặp ngày Lục Hợp.',
      actionableAdviceVi: 'Kiên trì sửa chữa điểm nghẽn hiện tại và dời lịch chốt quyết định sang sau tiết khí tháng kế tiếp.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Nguyệt Phá Ứng Kỳ Chương',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
          { op: 'liuyao_the_ung_relation', relation: 'THE_KHAC_UNG' },
        ],
      },
      claimVi: '[Lục Hào · Thân Cường Khắc Ứng Đắc Tài] Hào Thế vượng tướng chủ động khắc chế hào Ứng: đủ năng lực chinh phục mục tiêu thương mại và thu hồi thành quả thực chất.',
      actionableAdviceVi: 'Chủ động dẫn dắt tiến trình thương thảo và chốt mục tiêu bằng các cam kết định lượng rõ ràng.',
      classicalSource: 'Hoàng Kim Sách · Cầu Tài Đoạn Quyết',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theHuuTu' },
          { op: 'liuyao_the_ung_relation', relation: 'THE_SINH_UNG' },
        ],
      },
      claimVi: '[Lục Hào · Thân Suy Tiết Khí] Hào Thế vốn đang hưu tù lại còn sinh xuất cho hào Ứng: cảnh báo tình trạng tự làm hao mòn vốn liếng và sức lực vì chạy theo yêu cầu bên ngoài.',
      actionableAdviceVi: 'Dừng ngay các khoản chi chiều lòng đối tác không mang lại cam kết đối ứng tương xứng.',
      classicalSource: 'Bốc Phệ Chính Tông · Cầu Tài Thân Nhược Tiết Khí',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'hoaTienThan' },
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
        ],
      },
      claimVi: '[Lục Hào · Thừa Vượng Hóa Tiến] Hào Thế vượng tướng đồng hành cùng hào động Hóa Tiến Thần: đà thăng tiến công việc và mở rộng dự án đang vào guồng thuận lợi bậc nhất.',
      actionableAdviceVi: 'Tập trung toàn bộ nguồn lực nhân sự tốt nhất để mở rộng quy mô ngay trên đà thắng.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Thừa Vượng Hóa Tiến Luận',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'hoaHoiDauSinh' },
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
        ],
      },
      claimVi: '[Lục Hào · Vượng Thế Hồi Đầu Sinh] Hào Thế vượng lại có hào động hóa Hồi Đầu Sinh tiếp sức: nguồn lợi nhuận và uy tín được bồi đắp liên hoàn từ gốc đến ngọn.',
      actionableAdviceVi: 'Tái đầu tư lợi nhuận vào chính mô hình cốt lõi đang vận hành hiệu quả để hưởng lợi thế tích lũy.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Nguyên Thần Hồi Đầu Sinh',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'hoaHoiDauKhac' },
          { op: 'liuyao_state_flag', flag: 'theHuuTu' },
        ],
      },
      claimVi: '[Lục Hào · Suy Thế Phùng Hồi Đầu Khắc] Thế hào suy yếu kèm động hóa Hồi Đầu Khắc: cảnh báo sai lầm chiến thuật tự gây bất lợi, cần dừng lại hiệu chỉnh ngay từ gốc.',
      actionableAdviceVi: 'Tạm dừng giải ngân hoặc triển khai mới, mời bên thứ ba độc lập kiểm toán lại toàn bộ giả định của kế hoạch.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Hồi Đầu Khắc Trọng Đoạn',
    },
    {
      stratum: 2,
      domain: 'phuc',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_has_moving', value: false },
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
          { op: 'liuyao_the_ung_relation', relation: 'TY_HOA' },
        ],
      },
      claimVi: '[Lục Hào · Tĩnh Quái Thế Vượng Tỷ Hòa] Quẻ tĩnh bình ổn, Thế vượng và Thế - Ứng đồng hành: gia đạo an hòa, công việc hiện tại vững chãi không cần xáo trộn.',
      actionableAdviceVi: 'Duy trì nhịp vận hành chuẩn mực hiện có và trân trọng sự đồng thuận bình yên của tập thể.',
      classicalSource: 'Bốc Phệ Chính Tông · Lục Hào An Tĩnh Cát Đoạn',
    },
    {
      stratum: 2,
      domain: 'phu_the',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theTuanKhong' },
          { op: 'liuyao_state_flag', flag: 'ungTuanKhong' },
        ],
      },
      claimVi: '[Lục Hào · Thế Ứng Giai Không] Cả hào Thế lẫn hào Ứng cùng lâm Tuần Không: đôi bên đều chưa sẵn sàng cam kết thực chất, kế hoạch còn nằm trên ý tưởng.',
      actionableAdviceVi: 'Chưa nên ép ký kết vội; hãy để cả hai bên hoàn thiện điều kiện thực tế trước khi quay lại bàn đàm phán.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Thế Ứng Giai Không Luận',
    },
    {
      stratum: 2,
      domain: 'thien_di',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'theDong' },
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
        ],
      },
      claimVi: '[Lục Hào · Thế Vượng Phát Động Xuất Hành] Hào Thế vượng tướng chủ động phát động: chuyến đi xa, luân chuyển công tác hoặc khai mở thị trường mới đầy sinh lực thuận lợi.',
      actionableAdviceVi: 'Chủ động khởi hành đúng lịch trình đã chọn và tận dụng khí thế mở đường để thiết lập quan hệ mới.',
      classicalSource: 'Hoàng Kim Sách · Xuất Hành Chương',
    },
    {
      stratum: 2,
      domain: 'dien',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_state_flag', flag: 'hoaThoaiThan' },
          { op: 'liuyao_state_flag', flag: 'theHuuTu' },
        ],
      },
      claimVi: '[Lục Hào · Hưu Tù Hóa Thoái] Hào Thế suy lại gặp hào động Hóa Thoái: thời điểm thích hợp để rút gọn danh mục dàn trải, thu hồi vốn về giữ căn bản điền trạch.',
      actionableAdviceVi: 'Thực hiện chiến lược thu hẹp thông minh, giữ tiền mặt và củng cố hậu phương gia đình.',
      classicalSource: 'Tăng San Bốc Dịch — Dã Hạc Lão Nhân · Tri Thoái Bảo Toàn Luận',
    },
  ];


  const canonicalClassics = [
  {
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "theTuanKhong"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "liuyao_state_flag",
              "flag": "theDong"
            },
            {
              "op": "liuyao_state_flag",
              "flag": "theVuongTuong"
            }
          ]
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Tuần Không — Nguyên Lý Chân / Giả Không] Hào Thế lâm Tuần Không nhưng lại vượng tướng hoặc phát động là trạng thái 'Giả Không': sự việc chỉ tạm thời trì hoãn hay chưa lộ rõ ngay, đến kỳ Xuất Tuần hoặc ngày Xung Không sẽ thực thi.",
    "actionableAdviceVi": "Chưa nên kết luận thất bại khi kết quả chưa hiện ngay; tiếp tục chuẩn bị nguồn lực và chọn thời điểm chuyển sang chu kỳ mới để triển khai.",
    "classicalSource": "增刪卜易 · 旬空章第二十六 (zh_liuyao_zeng_shan_bu_yi.md:5358)",
    "hanziOriginal": "旺不為空，動不為空，有日建動爻生扶者不為空…月破為空…眞空即春土、夏金、秋木、三冬逢火是眞空。",
    "hanViet": "Vượng bất vi Không, động bất vi Không, hữu Nhật kiến động hào sinh phù giả bất vi Không... Nguyệt phá vi Không... Chân Không tức xuân Thổ, hạ Kim, thu Mộc, tam đông phùng Hỏa thị Chân Không.",
    "literalMeaningVi": "Hào vượng tướng, hào phát động hoặc được Nhật kiến/hào động sinh phù thì không phải Không thật (chỉ tạm ẩn chờ xuất Tuần); hào bị Nguyệt Phá hoặc rơi vào Chân Không theo mùa mới là Không hoàn toàn.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 2,
    "domain": "tat_ach",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "theTuanKhong"
        },
        {
          "op": "liuyao_state_flag",
          "flag": "theHuuTu"
        },
        {
          "op": "not",
          "arg": {
            "op": "liuyao_state_flag",
            "flag": "theDong"
          }
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Tuần Không — Thế Lâm Không Hưu Tù Tĩnh] Tâm thế hoặc thực lực chủ thể (Hào Thế) đang phân tán, thiếu chuẩn bị hoặc chưa có điều kiện ngoại cảnh nâng đỡ trong giai đoạn này.",
    "actionableAdviceVi": "Tạm hoãn quyết định cam kết lớn; ưu tiên bổ sung thông tin, củng cố năng lực và chờ thời điểm chín muồi hơn.",
    "classicalSource": "增刪卜易 · 旬空章第二十六 (zh_liuyao_zeng_shan_bu_yi.md:5358-5360)",
    "hanziOriginal": "凡遇旬空…靜而休囚無助，乃為到底全空。",
    "hanViet": "Phàm ngộ Tuần Không... tĩnh nhi hưu tù vô trợ, nãi vi đáo để toàn Không.",
    "literalMeaningVi": "Hào Thế rơi vào Tuần Không mà tĩnh lặng, lại hưu tù không được sinh trợ thì dễ rơi vào bế tắc hoặc khó thành tựu thực chất.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "phu_the",
    "polarity": "HUNG",
    "when": {
      "op": "liuyao_state_flag",
      "flag": "ungTuanKhong"
    },
    "claimVi": "[Tăng San Bốc Dịch · Tuần Không — Ứng Lâm Tuần Không] Đối tác, khách hàng hoặc điều kiện bên ngoài hiện chưa dứt khoát; hợp đồng hoặc lời hứa cần chờ kiểm chứng sau khi qua hạn Tuần Không.",
    "actionableAdviceVi": "Xác minh lại điều khoản bằng văn bản, đặt mốc thời gian phản hồi cụ thể và giữ phương án dự phòng.",
    "classicalSource": "增刪卜易 · 旬空章第二十六 (zh_liuyao_zeng_shan_bu_yi.md:5349-5360)",
    "hanziOriginal": "應爻旬空，對方猶疑未決或事未實。",
    "hanViet": "Ứng hào Tuần Không, đối phương do dự vị quyết hoặc sự vị thực.",
    "literalMeaningVi": "Hào Ứng (đối tác, mục tiêu hoặc hoàn cảnh đối diện) lâm Tuần Không báo hiệu phía đối ứng còn thiếu cam kết rõ ràng hoặc thông tin chưa đầy đủ.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 2,
    "domain": "quan",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "theNguyetPha"
        },
        {
          "op": "not",
          "arg": {
            "op": "liuyao_state_flag",
            "flag": "theDong"
          }
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Nguyệt Phá — Hào Tĩnh Vô Trợ] Chủ thể đang chịu sức ép trực tiếp từ bối cảnh tháng hiện tại (Nguyệt Phá) mà chưa có động lực xoay chuyển nội tại.",
    "actionableAdviceVi": "Không nên đối đầu trực diện với hoàn cảnh bất lợi trong tháng xung phá; giữ an toàn nguồn lực và chờ qua tháng sau.",
    "classicalSource": "增刪卜易 · 月破章第二十七 (zh_liuyao_zeng_shan_bu_yi.md:251,255)",
    "hanziOriginal": "月建沖之爲月破…惟靜而不動又無日辰動爻生助者則到底而破矣。",
    "hanViet": "Nguyệt kiến xung chi vi Nguyệt Phá... duy tĩnh nhi bất động hựu vô Nhật thần động hào sinh trợ giả tắc đáo để nhi phá hỹ.",
    "literalMeaningVi": "Hào bị Địa Chi tháng kiến trực xung gọi là Nguyệt Phá; nếu tĩnh mà hưu tù không có Nhật hay hào động cứu giúp thì lực suy tan rã.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 2,
    "domain": "quan",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "theNguyetPha"
        },
        {
          "op": "liuyao_state_flag",
          "flag": "theDong"
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Nguyệt Phá — Hào Động Xuất Nguyệt Thực Phá] Tuy gặp trở ngại thời điểm trước mắt nhưng bản thân đã chủ động chuyển động; sự việc có cơ hội tháo gỡ khi bước sang tháng mới hoặc ngày tương hợp.",
    "actionableAdviceVi": "Kiên trì giữ đà hành động có kiểm soát và đặt lịch tái đánh giá vào giai đoạn chuyển tháng tiếp theo.",
    "classicalSource": "增刪卜易 · 月破章第二十七 (zh_liuyao_zeng_shan_bu_yi.md:255)",
    "hanziOriginal": "神兆機於動…目下雖破，出月則不破，今日雖破，實破之日則不破，合之日則不破。",
    "hanViet": "Thần triệu cơ ư động... mục hạ tuy phá, xuất nguyệt tắc bất phá, kim nhật tuy phá, thực phá chi nhật tắc bất phá, hợp chi nhật tắc bất phá.",
    "literalMeaningVi": "Thần cơ hiện ở hào động: dẫu hiện tại lâm Nguyệt Phá nhưng nếu phát động thì qua tháng, đến ngày Thực Phá hoặc ngày Hợp Phá sẽ hết phá.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "liuyao_state_flag",
      "flag": "hoaTienThan"
    },
    "claimVi": "[Tăng San Bốc Dịch · Tiến Thần] Xu hướng sự việc đang tiến triển theo chiều tăng dần quy mô, ảnh hưởng và đà phát triển — rất thuận nếu đây là hào cát hoặc Dụng Thần.",
    "actionableAdviceVi": "Tận dụng đà tăng trưởng để mở rộng hợp tác hoặc đẩy nhanh tiến độ hạng mục trọng tâm.",
    "classicalSource": "增刪卜易 · 進神退神章第二十九 (zh_liuyao_zeng_shan_bu_yi.md:439-447)",
    "hanziOriginal": "亥化子，寅化卯，巳化午，申化酉，丑化辰，辰化未，未化戌…進神由此而進也，如春天花木枝繁葉茂。",
    "hanViet": "Hợi hóa Tý, Dần hóa Mão, Tỵ hóa Ngọ, Thân hóa Dậu, Sửu hóa Thìn, Thìn hóa Mùi, Mùi hóa Tuất... Tiến Thần do thử nhi tiến dã, như xuân thiên hoa mộc chi phồn diệp mậu.",
    "literalMeaningVi": "Bảy cặp Địa Chi hóa Tiến Thần tượng trưng cho khí lực tăng trưởng liên tục như cây cối mùa xuân nảy lộc xum xuê.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tai",
    "polarity": "TRUNG",
    "when": {
      "op": "liuyao_state_flag",
      "flag": "hoaThoaiThan"
    },
    "claimVi": "[Tăng San Bốc Dịch · Thoái Thần] Động lực hoặc quy mô của yếu tố hóa Thoái đang thu hẹp dần; nếu là Kỵ Thần (rủi ro/trở ngại) thì đây là tín hiệu giảm nhẹ đáng mừng.",
    "actionableAdviceVi": "Tinh gọn đầu tư, tránh mở rộng dàn trải và thu hồi dần các hạng mục kém hiệu quả.",
    "classicalSource": "增刪卜易 · 進神退神章第二十九 (zh_liuyao_zeng_shan_bu_yi.md:443-449)",
    "hanziOriginal": "子化亥，卯化寅，午化巳，酉化申，辰化丑，未化辰，戌化未…退神由此而退也，如秋天花木漸漸凋零。",
    "hanViet": "Tý hóa Hợi, Mão hóa Dần, Ngọ hóa Tỵ, Dậu hóa Thân, Thìn hóa Sửu, Mùi hóa Thìn, Tuất hóa Mùi... Thoái Thần do thử nhi thoái dã, như thu thiên hoa mộc tiệm tiệm điêu linh.",
    "literalMeaningVi": "Bảy cặp Địa Chi hóa Thoái Thần tượng trưng cho khí thế giảm dần, co hẹp hoặc rút lui như lá cây mùa thu.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 2,
    "domain": "phuc",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "hasPhucThan"
        },
        {
          "op": "liuyao_state_flag",
          "flag": "phiSinhPhuc"
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Phi Phục Thần — Phi Lai Sinh Phục] Nguồn lực hoặc cơ hội cốt lõi chưa lộ diện công khai trên bề mặt nhưng đang được điều kiện hiện tại âm thầm bảo trợ và nuôi lớn.",
    "actionableAdviceVi": "Kiên nhẫn bồi đắp mối quan hệ hậu thuẫn và chuẩn bị sẵn sàng cho thời điểm cơ hội chính thức xuất hiện.",
    "classicalSource": "增刪卜易 · 飛伏神章第二十八 (zh_liuyao_zeng_shan_bu_yi.md:333,344)",
    "hanziOriginal": "亥水而生寅木，謂之飛來生伏得長生，此用神不現，尋得伏神而遇生扶有用。",
    "hanViet": "Hợi Thủy nhi sinh Dần Mộc, vị chi Phi lai sinh Phục đắc Trường Sinh, thử Dụng Thần bất hiện, tầm đắc Phục Thần nhi ngộ sinh phù hữu dụng.",
    "literalMeaningVi": "Dụng Thần ẩn dưới hào Phi Thần nhưng được Phi Thần tương sinh (Phi sinh Phục) là tượng được nâng đỡ nuôi dưỡng ngầm, tuy ẩn mà hữu dụng.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 2,
    "domain": "tat_ach",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "hasPhucThan"
        },
        {
          "op": "liuyao_state_flag",
          "flag": "phiKhacPhuc"
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Phi Phục Thần — Phi Lai Khắc Phục] Yếu tố đang tìm kiếm bị kìm hãm bởi chính hoàn cảnh hoặc cấu trúc hiện hành bao bọc bên trên.",
    "actionableAdviceVi": "Xem xét gỡ bỏ ràng buộc hiện tại hoặc tìm kênh tiếp cận mới thay vì cố chờ kết quả từ kênh cũ.",
    "classicalSource": "增刪卜易 · 飛伏神章第二十八 (zh_liuyao_zeng_shan_bu_yi.md:342,350)",
    "hanziOriginal": "辰土克子水，此乃飛來克伏，謂之飛克，伏神遭克害，名爲伏神受制，有用亦無用矣。",
    "hanViet": "Thìn Thổ khắc Tý Thủy, thử nãi Phi lai khắc Phục, vị chi Phi khắc, Phục Thần tao khắc hại, danh vi Phục Thần thụ chế.",
    "literalMeaningVi": "Phục Thần ẩn dưới hào Phi Thần bị chính Phi Thần khắc chế gọi là Phi Khắc Phục, khiến nguồn lực tiềm ẩn khó thoát ra được.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "liuyao_state_flag",
          "flag": "hasPhucThan"
        },
        {
          "op": "liuyao_state_flag",
          "flag": "phiLamKhongPha"
        }
      ]
    },
    "claimVi": "[Tăng San Bốc Dịch · Phi Phục Thần — Không Hạ Phục Thần Dị Ư Dẫn Bạt] Rào cản bề mặt hiện đang lỏng lẻo hoặc tạm thời vắng bóng, tạo điều kiện thuận lợi để cơ hội ẩn tàng nhanh chóng lộ diện.",
    "actionableAdviceVi": "Chủ động bước ra nắm bắt cơ hội khi khoảng trống thuận lợi xuất hiện.",
    "classicalSource": "增刪卜易 · 飛伏神章第二十八 (zh_liuyao_zeng_shan_bu_yi.md:344-346)",
    "hanziOriginal": "空下伏神，易於引撥…但得飛神臨破休囚入墓而伏神皆易出也。",
    "hanViet": "Không hạ Phục Thần, dị ư dẫn bạt... đãn đắc Phi Thần lâm phá hưu tù nhập mộ nhi Phục Thần giai dị xuất dã.",
    "literalMeaningVi": "Phục Thần nằm dưới Phi Thần lâm Tuần Không hoặc Nguyệt Phá thì lớp che chắn mỏng yếu nên Phục Thần rất dễ xuất hiện.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "quan",
    "polarity": "TRUNG",
    "when": {
      "op": "liuyao_state_flag",
      "flag": "theAmDong"
    },
    "claimVi": "[Tăng San Bốc Dịch · Ám Động & Nhật Phá] Dù bề ngoài có vẻ yên tĩnh, chủ thể đang âm thầm tích tụ lực đẩy và biến chuyển ngầm dưới tác động trực tiếp của hoàn cảnh ngày gieo quẻ.",
    "actionableAdviceVi": "Quan sát kỹ các chuyển động hậu trường và giữ tâm thế chủ động chuẩn bị trước thay đổi sắp tới.",
    "classicalSource": "增刪卜易 · 暗動章第二十二 (zh_liuyao_zeng_shan_bu_yi.md:5226)",
    "hanziOriginal": "靜爻旺相日辰沖之爲暗動，靜爻休囚日辰沖之爲破。",
    "hanViet": "Tĩnh hào vượng tướng Nhật thần xung chi vi Ám Động, tĩnh hào hưu tù Nhật thần xung chi vi Phá.",
    "literalMeaningVi": "Hào tĩnh nhưng vượng tướng mà bị Nhật thần xung kích gọi là Ám Động (chuyển động ngầm); hào tĩnh mà hưu tù bị Nhật xung mới gọi là Nhật Phá.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "liuyao_state_flag",
      "flag": "hoaHoiDauSinh"
    },
    "claimVi": "[Tăng San Bốc Dịch · Biến Hào — Hồi Đầu Sinh] Bước chuyển đổi đang thực hiện sẽ mang lại nguồn lực bồi đắp ngược trở lại, càng đi sâu càng có hậu thuẫn.",
    "actionableAdviceVi": "Mạnh dạn triển khai bước tiếp theo vì hệ quả lâu dài mang tính nuôi dưỡng tích cực.",
    "classicalSource": "增刪卜易 · 卦變生克墓絕章第二十四 (zh_liuyao_zeng_shan_bu_yi.md:5273-5275)",
    "hanziOriginal": "動爻變出回頭生，諸事得助而吉。",
    "hanViet": "Động hào biến xuất hồi đầu sinh, chư sự đắc trợ nhi cát.",
    "literalMeaningVi": "Hào phát động biến sang hào mới có Ngũ Hành sinh ngược lại hào gốc gọi là Hồi Đầu Sinh, báo hiệu hậu thuẫn tăng cường.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tat_ach",
    "polarity": "HUNG",
    "when": {
      "op": "liuyao_state_flag",
      "flag": "hoaHoiDauKhac"
    },
    "claimVi": "[Tăng San Bốc Dịch · Biến Hào — Hồi Đầu Khắc] Phương án hành động hiện tại tiềm ẩn hệ quả tự triệt tiêu hoặc gây áp lực ngược trở lại bản thân ở chặng cuối.",
    "actionableAdviceVi": "Rà soát lại rủi ro dài hạn trước khi ký kết hoặc điều chỉnh phương án để tránh tự làm khó mình về sau.",
    "classicalSource": "增刪卜易 · 卦變生克墓絕章第二十四 (zh_liuyao_zeng_shan_bu_yi.md:5273)",
    "hanziOriginal": "凡遇卦化克者，不論用神之衰旺皆以凶推。",
    "hanViet": "Phàm ngộ quái hóa khắc giả, bất luận Dụng Thần chi suy vượng giai dĩ hung suy.",
    "literalMeaningVi": "Hào động hoặc quẻ biến quay lại khắc chế gốc (Hồi Đầu Khắc) là dấu hiệu phản tác dụng ở giai đoạn sau.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "phu_the",
    "polarity": "CAT",
    "when": {
      "op": "liuyao_the_ung_relation",
      "relation": "UNG_SINH_THE"
    },
    "claimVi": "[Tăng San Bốc Dịch · Tương Quan Thế – Ứng Hỗ Trợ] Hoàn cảnh và đối tác (Ứng) đang có xu hướng nâng đỡ, thuận lợi cho phía chủ thể (Thế).",
    "actionableAdviceVi": "Chủ động đề xuất hợp tác minh bạch để tận dụng thiện chí sẵn có từ đối tác.",
    "classicalSource": "增刪卜易 · 世應章 (zh_liuyao_zeng_shan_bu_yi.md)",
    "hanziOriginal": "世應相生相合，主客協和；世應相沖相克，多有阻隔。",
    "hanViet": "Thế Ứng tương sinh tương hợp, chủ khách hiệp hòa; Thế Ứng tương xung tương khắc, đa hữu trở cách.",
    "literalMeaningVi": "Hào Thế và Hào Ứng sinh hợp thì chủ – khách thuận thảo; xung khắc thì cần thương lượng điều chỉnh kỳ vọng.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "liuyao_has_moving",
      "value": true
    },
    "claimVi": "[Mai Hoa Dịch Số · Thể Dụng Tổng Quyết — Phân Chủ Khách] Cấu trúc Bản Quái – Hỗ Quái – Biến Quái cho phép nhìn trọn dòng thời gian khởi đầu, quá trình chuyển tiếp và kết quả cuối cùng của vấn đề.",
    "actionableAdviceVi": "Đánh giá công việc theo cả ba chặng (khởi đầu – quá trình – kết cục) thay vì chỉ nhìn phản ứng tức thời.",
    "classicalSource": "梅花易數 · 體用總訣 (zh_iching_mei_hua_yi_shu.md:860,1183)",
    "hanziOriginal": "體卦為主，用卦為事，互卦為事之中間，變卦為事之終。",
    "hanViet": "Thể quái vi chủ, Dụng quái vi sự, Hỗ quái vi sự chi trung gian, Biến quái vi sự chi chung.",
    "literalMeaningVi": "Quẻ Thể là bản thân chủ thể, quẻ Dụng là sự việc hoặc đối tượng, quẻ Hỗ là diễn biến trung gian, quẻ Biến là kết cục sau cùng.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "liuyao_the_ung_relation",
      "relation": "UNG_SINH_THE"
    },
    "claimVi": "[Mai Hoa Dịch Số · Thể Dụng — Dụng Sinh Thể] Hoàn cảnh bên ngoài đang tạo điều kiện thuận lợi bồi đắp trực tiếp cho mục tiêu của bạn.",
    "actionableAdviceVi": "Mở lòng tiếp nhận cơ hội và hợp tác cùng nguồn lực đang tìm đến.",
    "classicalSource": "梅花易數 · 體用總訣 (zh_iching_mei_hua_yi_shu.md:1187)",
    "hanziOriginal": "用生體，有進益之喜。",
    "hanViet": "Dụng sinh Thể, hữu tiến ích chi hỉ.",
    "literalMeaningVi": "Quẻ Dụng sinh cho quẻ Thể là dấu hiệu thu được lợi ích, trợ lực từ sự việc hoặc đối tác.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "liuyao_the_ung_relation",
      "relation": "THE_KHAC_UNG"
    },
    "claimVi": "[Mai Hoa Dịch Số · Thể Dụng — Thể Khắc Dụng] Bạn giữ thế chủ động kiểm soát tình hình; dù có độ thử thách nhất định, nỗ lực thực thi sẽ mang lại kết quả.",
    "actionableAdviceVi": "Giữ vững kỷ luật thực thi và giải quyết dứt điểm từng đầu việc.",
    "classicalSource": "梅花易數 · 體用總訣 (zh_iching_mei_hua_yi_shu.md:1187)",
    "hanziOriginal": "體克用，諸事吉。",
    "hanViet": "Thể khắc Dụng, chư sự cát.",
    "literalMeaningVi": "Quẻ Thể khắc chế được quẻ Dụng là chủ thể làm chủ tình thế, việc khó nhưng làm được.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tai",
    "polarity": "TRUNG",
    "when": {
      "op": "liuyao_the_ung_relation",
      "relation": "THE_SINH_UNG"
    },
    "claimVi": "[Mai Hoa Dịch Số · Thể Dụng — Thể Sinh Dụng (Tiết Khí)] Bạn đang đầu tư nhiều tâm sức hoặc tài chính cho đối tượng/dự án; cần tính kỹ điểm hòa vốn và giới hạn nguồn lực.",
    "actionableAdviceVi": "Đặt ngưỡng ngân sách và thời gian rõ ràng để tránh hao tổn kéo dài.",
    "classicalSource": "梅花易數 · 體用總訣 (zh_iching_mei_hua_yi_shu.md:1185-1187)",
    "hanziOriginal": "體生用，有耗失之患。",
    "hanViet": "Thể sinh Dụng, hữu hao thất chi hoạn.",
    "literalMeaningVi": "Quẻ Thể sinh cho quẻ Dụng là bị tiết khí, dễ tốn công sức hoặc chi phí nhiều hơn thu về.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "tat_ach",
    "polarity": "HUNG",
    "when": {
      "op": "liuyao_the_ung_relation",
      "relation": "UNG_KHAC_THE"
    },
    "claimVi": "[Mai Hoa Dịch Số · Thể Dụng — Dụng Khắc Thể] Bối cảnh hiện tại mang nhiều lực cản và yêu cầu khắt khe; không thích hợp mạo hiểm đối đầu.",
    "actionableAdviceVi": "Ưu tiên bảo toàn nội lực, lắng nghe phản biện và tìm yếu tố trung gian hóa giải áp lực.",
    "classicalSource": "梅花易數 · 體用總訣 (zh_iching_mei_hua_yi_shu.md:1187)",
    "hanziOriginal": "用克體，諸事凶。",
    "hanViet": "Dụng khắc Thể, chư sự hung.",
    "literalMeaningVi": "Quẻ Dụng khắc quẻ Thể báo hiệu áp lực từ bên ngoài lấn át, cần thận trọng phòng thủ.",
    "classicalStatus": "verified"
  },
  {
    "stratum": 1,
    "domain": "phuc",
    "polarity": "CAT",
    "when": {
      "op": "liuyao_the_ung_relation",
      "relation": "TY_HOA"
    },
    "claimVi": "[Mai Hoa Dịch Số · Thể Dụng — Tỷ Hòa] Chủ thể và đối tác cùng chí hướng, đồng điệu nhịp làm việc nên dễ đạt đồng thuận.",
    "actionableAdviceVi": "Đẩy mạnh hợp tác đồng đội và chốt các thỏa thuận dựa trên lợi ích song phương.",
    "classicalSource": "梅花易數 · 體用總訣 (zh_iching_mei_hua_yi_shu.md:1187)",
    "hanziOriginal": "體用比和，則百事順遂。",
    "hanViet": "Thể Dụng tỷ hòa, tắc bách sự thuận toại.",
    "literalMeaningVi": "Quẻ Thể và quẻ Dụng đồng hành Ngũ Hành gọi là Tỷ Hòa, chủ đồng thuận và suôn sẻ.",
    "classicalStatus": "verified"
  }
];

  return [...raw, ...canonicalClassics].map((r, i) => ({

    id: `VM-LY-${String(i + 1).padStart(3, '0')}`,
    silo: 'liuyao',
    ...r,
  }));
}
