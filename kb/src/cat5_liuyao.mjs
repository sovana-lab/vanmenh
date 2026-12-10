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

  const expandedLiuyaoDiagnostics = [
    // ── 4. Dụng Thần — Nguyên Vị, Lưỡng Hiện, Nhật Nguyệt & Phục Thần (6 rules) ──
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'CAT',
      when: { op: 'liuyao_dung_than_status', source: 'HEXAGRAM_LINE' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Hiển Hiện Bản Quái] Dụng Thần xuất hiện trực tiếp trên sáu hào của Bản Quái: đối tượng cầu hỏi, mục tiêu hoặc nhân sự then chốt đang hiện diện rõ ràng trong cục diện thực tế.',
      actionableAdviceVi: 'Tập trung quan sát vượng suy và tương tác trực tiếp của hào Dụng Thần với Nhật Nguyệt để định thời điểm hành động.',
      classicalSource: '增刪卜易 · 用神章第八 (zh_liuyao_zeng_shan_bu_yi.md:192)',
      hanziOriginal: '凡占諸事，先看用神。用神旺相，諸事皆吉。',
      hanViet: 'Phàm chiêm chư sự, tiên khán Dụng Thần. Dụng Thần vượng tướng, chư sự giai cát.',
      literalMeaningVi: 'Khi gieo quẻ hỏi mọi việc, trước hết phải xét Dụng Thần; Dụng Thần vượng tướng thì sự việc hanh thông.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'liuyao_dung_than_status', source: 'NHAT_NGUYET' },
      claimVi: '[Tăng San Bốc Dịch · Nhật Nguyệt Kiến Tác Dụng Thần] Dụng Thần tuy không hiện trên quẻ nhưng lại chính là Nhật Thần hoặc Nguyệt Kiến đương lệnh: mục tiêu được thời vận và bối cảnh vĩ mô trực tiếp bảo chứng.',
      actionableAdviceVi: 'Bám sát nhịp thời vụ, chính sách hoặc lịch trình chung của thị trường vì thời thế đang nâng đỡ mục tiêu này.',
      classicalSource: '增刪卜易 · 月將章第十六 · 日辰章第十七 (zh_liuyao_zeng_shan_bu_yi.md:210-212)',
      hanziOriginal: '卦中無用神，以日月為用神，大旺之象。',
      hanViet: 'Quái trung vô Dụng Thần, dĩ Nhật Nguyệt vi Dụng Thần, đại vượng chi tượng.',
      literalMeaningVi: 'Trong quẻ không hiện Dụng Thần mà lấy Nhật hoặc Nguyệt làm Dụng Thần là tượng đắc thời đại vượng.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'TRUNG',
      when: { op: 'liuyao_dung_than_status', isLuongHien: true },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Lưỡng Hiện] Dụng Thần xuất hiện ở hai hào khác nhau trong cùng một quẻ: trước mắt có hơn một lựa chọn, nguồn thu hoặc phương án song song cần phân biệt chính – phụ.',
      actionableAdviceVi: 'So sánh kỹ phương án nào đang phát động hoặc không bị Không – Phá để dồn nguồn lực vào lựa chọn thực chất nhất.',
      classicalSource: '增刪卜易 · 用神章第八 · 用神兩現 (zh_liuyao_zeng_shan_bu_yi.md:192)',
      hanziOriginal: '用神兩現，舍其休囚而用旺相，舍其靜爻而用動爻。',
      hanViet: 'Dụng Thần lưỡng hiện, xả kỳ hưu tù nhi dụng vượng tướng, xả kỳ tĩnh hào nhi dụng động hào.',
      literalMeaningVi: 'Khi Dụng Thần hiện hai lần, bỏ hào hưu tù lấy hào vượng tướng, bỏ hào tĩnh lấy hào động làm trọng tâm.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'phuc',
      polarity: 'TRUNG',
      when: { op: 'liuyao_dung_than_status', source: 'PHUC_THAN' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Ẩn Phục] Dụng Thần không lộ trên Bản Quái mà ẩn tàng ở tầng Phục Thần dưới Phi Thần: cơ hội, thông tin hoặc đối tượng cầu tìm hiện còn bị che khuất, chưa lộ diện hoàn toàn.',
      actionableAdviceVi: 'Kiên nhẫn điều tra sâu hơn đằng sau bề nổi sự việc và chờ thời điểm Phi Thần bị xung khai để Dụng Thần xuất lộ.',
      classicalSource: '增刪卜易 · 飛伏神章 (zh_liuyao_zeng_shan_bu_yi.md:192)',
      hanziOriginal: '卦無用神，須尋伏神；伏神得引拔則出。',
      hanViet: 'Quái vô Dụng Thần, tu tầm Phục Thần; Phục Thần đắc dẫn bạt tắc xuất.',
      literalMeaningVi: 'Quẻ không có Dụng Thần phải tìm Phục Thần; Phục Thần được dẫn dắt hoặc xung khai thì mới hiển lộ.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: { op: 'liuyao_dung_than_status', source: 'PHUC_THAN', phucStatus: 'HUU_DUNG' },
      claimVi: '[Tăng San Bốc Dịch · Phục Thần Hữu Dụng] Dụng Thần tuy ẩn phục nhưng đắc Nhật Nguyệt sinh phù, Phi Thần sinh hoặc Phi Thần lâm Không Phá: nguồn lực ngầm hoàn toàn có khả năng bứt phá lộ diện đúng lúc.',
      actionableAdviceVi: 'Tiếp tục theo đuổi phương án dự phòng đang ấp ủ và chuẩn bị sẵn điều kiện kích hoạt khi đến ngày xung Phi Thần.',
      classicalSource: '增刪卜易 · 飛伏神章 · 伏神有用 (zh_liuyao_zeng_shan_bu_yi.md:192)',
      hanziOriginal: '伏神旺相、得日月生扶、飛神生伏、飛神空破者，皆為有用。',
      hanViet: 'Phục Thần vượng tướng, đắc Nhật Nguyệt sinh phù, Phi Thần sinh Phục, Phi Thần Không Phá giả, giai vi hữu dụng.',
      literalMeaningVi: 'Phục Thần vượng tướng, được Nhật Nguyệt hay Phi Thần sinh phù hoặc Phi Thần gặp Không Phá đều là Phục Thần hữu dụng.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_dung_than_status', source: 'PHUC_THAN', phucStatus: 'VO_DUNG' },
      claimVi: '[Tăng San Bốc Dịch · Phục Thần Vô Dụng] Dụng Thần ẩn phục lại bị hưu tù, Nhật Nguyệt khắc chế hoặc bị Phi Thần đè nén không thể thoát ra: điều kiện khách quan hiện chưa hội đủ để sự việc thành hình.',
      actionableAdviceVi: 'Không nên đổ thêm chi phí theo đuổi mục tiêu đang bế tắc này; hãy chuyển hướng sang kế hoạch khả thi hơn.',
      classicalSource: '增刪卜易 · 飛伏神章 · 伏神無用 (zh_liuyao_zeng_shan_bu_yi.md:192)',
      hanziOriginal: '伏神休囚無氣、被日月沖克、飛神克伏者，終不得出。',
      hanViet: 'Phục Thần hưu tù vô khí, bị Nhật Nguyệt xung khắc, Phi Thần khắc Phục giả, chung bất đắc xuất.',
      literalMeaningVi: 'Phục Thần suy yếu vô khí lại bị Nhật Nguyệt hay Phi Thần khắc chế thì khó lòng xuất hiện thành việc.',
      classicalStatus: 'verified',
    },

    // ── 5. Nguyên Thần · Kỵ Thần · Cừu Thần (6 rules) ──────────────────────
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_the_ung_relation', relation: 'UNG_SINH_THE' },
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
        ],
      },
      claimVi: '[Tăng San Bốc Dịch · Nguyên Thần Vượng Tương Sinh Thế] Hào Thế đắc lệnh vượng tướng lại có hào Ứng đóng vai trò Nguyên Thần tương sinh: nội lực vững vàng kết hợp nguồn trợ lực dồi dào, mưu sự đại cát.',
      actionableAdviceVi: 'Mạnh dạn mở rộng quy mô hợp tác hoặc ký kết dài hạn vì cả chủ thể lẫn nguồn sinh trợ đều sung sức.',
      classicalSource: '增刪卜易 · 用神元神忌神仇神章第九 (zh_liuyao_zeng_shan_bu_yi.md:194)',
      hanziOriginal: '生用神者為元神，元神旺相發動，則用神得益。',
      hanViet: 'Sinh Dụng Thần giả vi Nguyên Thần, Nguyên Thần vượng tướng phát động, tắc Dụng Thần đắc ích.',
      literalMeaningVi: 'Hào sinh cho Dụng Thần gọi là Nguyên Thần; Nguyên Thần vượng tướng trợ giúp thì bản thân và sự việc đắc lợi.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_the_ung_relation', relation: 'UNG_SINH_THE' },
          { op: 'liuyao_state_flag', flag: 'ungDong' },
        ],
      },
      claimVi: '[Tăng San Bốc Dịch · Nguyên Thần Phát Động Sinh Thế] Hào Ứng sinh Thế lại phát động trực tiếp: quý nhân, nhà đầu tư hoặc đối tác đang chủ động triển khai hành động hỗ trợ thực tế cho đương số.',
      actionableAdviceVi: 'Chủ động kết nối và chốt lịch làm việc ngay để đón trọn nhịp thiện chí đang phát động từ phía đối phương.',
      classicalSource: '增刪卜易 · 元神忌神衰旺章第十 (zh_liuyao_zeng_shan_bu_yi.md:196)',
      hanziOriginal: '元神發動來生，事必有成。',
      hanViet: 'Nguyên Thần phát động lai sinh, sự tất hữu thành.',
      literalMeaningVi: 'Nguyên Thần phát động đến tương sinh là dấu hiệu sự việc chắc chắn có trợ lực để hoàn thành.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_the_ung_relation', relation: 'UNG_KHAC_THE' },
          { op: 'liuyao_state_flag', flag: 'ungDong' },
        ],
      },
      claimVi: '[Tăng San Bốc Dịch · Kỵ Thần Phát Động Khắc Thế] Hào Ứng khắc Thế lại phát động mạnh: đối thủ cạnh tranh, rào cản pháp lý hoặc yêu cầu khắt khe từ đối tác đang trực tiếp gây áp lực lên vị thế của mình.',
      actionableAdviceVi: 'Giữ vững thế phòng thủ, kiểm tra chặt điều khoản phạt hợp đồng và không ký cam kết bất lợi dưới áp lực gấp gáp.',
      classicalSource: '增刪卜易 · 用神元神忌神仇神章第九 (zh_liuyao_zeng_shan_bu_yi.md:194)',
      hanziOriginal: '克用神者為忌神，忌神發動來克，諸事多阻。',
      hanViet: 'Khắc Dụng Thần giả vi Kỵ Thần, Kỵ Thần phát động lai khắc, chư sự đa trở.',
      literalMeaningVi: 'Hào khắc chế Dụng Thần gọi là Kỵ Thần; Kỵ Thần phát động tấn công khiến sự việc gặp nhiều trở lực.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_the_ung_relation', relation: 'UNG_KHAC_THE' },
          { op: 'liuyao_state_flag', flag: 'theHuuTu' },
        ],
      },
      claimVi: '[Tăng San Bốc Dịch · Thế Nhược Phùng Kỵ Thần Áp Chế] Hào Thế hưu tù thất lệnh lại gặp hào Ứng khắc chế (thế Kỵ Thần lấn át): lực bất tòng tâm, dễ chịu thiệt thòi nếu cố đối đầu trực diện.',
      actionableAdviceVi: 'Tạm rút về củng cố sức khỏe, tài chính và tìm người trung gian hóa giải thay vì tranh chấp tay đôi.',
      classicalSource: '增刪卜易 · 元神忌神衰旺章第十 (zh_liuyao_zeng_shan_bu_yi.md:196)',
      hanziOriginal: '用神休囚，忌神旺相而克，凶莫大焉。',
      hanViet: 'Dụng Thần hưu tù, Kỵ Thần vượng tướng nhi khắc, hung mạc đại yên.',
      literalMeaningVi: 'Bản thân suy yếu mà gặp lực khắc chế đang mạnh là thế bất lợi, cần tránh đối đầu mạo hiểm.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_the_ung_relation', relation: 'THE_SINH_UNG' },
          { op: 'liuyao_state_flag', flag: 'theDong' },
        ],
      },
      claimVi: '[Tăng San Bốc Dịch · Cừu Thần Tiết Khí — Thế Động Sinh Ứng] Hào Thế phát động sinh xuất cho hào Ứng: bản thân chủ động dốc vốn, công sức hoặc nhượng bộ cho phía bên kia (tượng tiết khí sinh trợ ngoại lực).',
      actionableAdviceVi: 'Định rõ điều kiện hoàn vốn và mốc nghiệm thu cụ thể trước khi tiếp tục bỏ thêm nguồn lực một chiều.',
      classicalSource: '增刪卜易 · 用神元神忌神仇神章第九 (zh_liuyao_zeng_shan_bu_yi.md:194)',
      hanziOriginal: '克制元神、助忌神者為仇神；世動生應，主耗泄於彼。',
      hanViet: 'Khắc chế Nguyên Thần, trợ Kỵ Thần giả vi Cừu Thần; Thế động sinh Ứng, chủ hao tiết ư bỉ.',
      literalMeaningVi: 'Hào làm hao tiết Nguyên Thần hoặc sinh trợ lực cản gọi là Cừu Thần; Thế động sinh Ứng dễ hao sức cho đối phương.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'liuyao_the_ung_relation', relation: 'TY_HOA' },
          { op: 'liuyao_state_flag', flag: 'theVuongTuong' },
        ],
      },
      claimVi: '[Tăng San Bốc Dịch · Thế Vượng Ứng Hòa — Đồng Tâm Hiệp Lực] Hào Thế vượng tướng kết hợp Thế – Ứng tỷ hòa: đôi bên có thực lực ngang hàng, đồng điệu mục tiêu và rất thuận lợi cho hợp tác song phương.',
      actionableAdviceVi: 'Thống nhất nguyên tắc chia sẻ quyền lợi 50-50 minh bạch để quan hệ hợp tác phát triển bền vững lâu dài.',
      classicalSource: '增刪卜易 · 世應章第六 (zh_liuyao_zeng_shan_bu_yi.md:188)',
      hanziOriginal: '世應比和旺相，主客同心，謀事易就。',
      hanViet: 'Thế Ứng tỷ hòa vượng tướng, chủ khách đồng tâm, mưu sự dị tựu.',
      literalMeaningVi: 'Thế và Ứng đồng hành lại vượng tướng thì chủ khách đồng lòng, mọi kế hoạch dễ dàng thành công.',
      classicalStatus: 'verified',
    },

    // ── 6. Nhật Kiến · Nguyệt Kiến — Nhật Phá, Ám Động & Nguyệt Phá (6 rules) ──
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic: 'AM_DONG' },
      claimVi: '[Tăng San Bốc Dịch · Hào Thế Ám Động] Hào Thế vốn vượng tướng gặp Nhật Thần xung thành Ám Động: cơ hội hoặc chuyển biến diễn ra nhanh chóng, ngầm thúc đẩy sự việc tăng tốc ngay trong ngắn hạn.',
      actionableAdviceVi: 'Chớp lấy nhịp hành động nhanh gọn vì nội lực đang đủ mạnh để biến xung lực bất ngờ thành đòn bẩy bứt phá.',
      classicalSource: '增刪卜易 · 暗動章第二十二 (zh_liuyao_zeng_shan_bu_yi.md:222)',
      hanziOriginal: '旺相之靜爻，日辰沖之為暗動，主事速成。',
      hanViet: 'Vượng tướng chi tĩnh hào, Nhật Thần xung chi vi Ám Động, chủ sự tốc thành.',
      literalMeaningVi: 'Hào tĩnh đang vượng tướng được Nhật Thần xung kích trở thành Ám Động, báo hiệu diễn biến nhanh và có lực.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'AM_DONG' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Ám Động] Dụng Thần vượng tướng đắc Nhật Thần xung thành Ám Động: tín hiệu tích cực đang vận hành ngầm, kết quả hoặc tin vui dễ xuất hiện sớm hơn dự kiến.',
      actionableAdviceVi: 'Hoàn tất khâu chuẩn bị hồ sơ, sản phẩm hoặc nguồn vốn sẵn sàng để tiếp nhận kết quả ngay khi cơ hội mở ra.',
      classicalSource: '增刪卜易 · 暗動章第二十二 (zh_liuyao_zeng_shan_bu_yi.md:222)',
      hanziOriginal: '用神暗動，有暗中相助之機，應期甚速。',
      hanViet: 'Dụng Thần Ám Động, hữu ám trung tương trợ chi cơ, ứng kỳ thậm tốc.',
      literalMeaningVi: 'Dụng Thần gặp Ám Động là có cơ duyên trợ lực ngầm, thời điểm ứng nghiệm thường diễn ra rất nhanh.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic: 'NHAT_PHA' },
      claimVi: '[Tăng San Bốc Dịch · Hào Thế Nhật Phá] Hào Thế suy yếu hưu tù lại bị Nhật Thần xung phá (Nhật Phá): tinh thần hoặc điều kiện thực thi trong ngày hiện tại đang phân tán, dễ gặp trục trặc đột xuất.',
      actionableAdviceVi: 'Hoãn các quyết định quan trọng sang ngày khác và tránh ký kết hay tranh luận căng thẳng trong hôm nay.',
      classicalSource: '增刪卜易 · 日辰章第十七 · 動散章第二十三 (zh_liuyao_zeng_shan_bu_yi.md:212-224)',
      hanziOriginal: '休囚之靜爻，日辰沖之為日破，主事難成。',
      hanViet: 'Hưu tù chi tĩnh hào, Nhật Thần xung chi vi Nhật Phá, chủ sự nan thành.',
      literalMeaningVi: 'Hào tĩnh đang suy yếu mà bị Nhật Thần xung kích thành Nhật Phá, báo hiệu sức lực bị đánh tan khó thành việc.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'NHAT_PHA' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Nhật Phá] Dụng Thần suy yếu gặp Nhật Thần xung phá: mục tiêu cầu tài hoặc giao dịch dự kiến đang gặp biến cố làm phân tán nguồn lực, khó chốt được ngay.',
      actionableAdviceVi: 'Kiểm tra lại tính khả thi của giao dịch, không giải ngân vội khi các cam kết cốt lõi chưa được củng cố.',
      classicalSource: '增刪卜易 · 日辰章第十七 (zh_liuyao_zeng_shan_bu_yi.md:212)',
      hanziOriginal: '用神休囚遇日沖破，則如散沙難聚。',
      hanViet: 'Dụng Thần hưu tù ngộ Nhật xung phá, tắc như tán sa nan tụ.',
      literalMeaningVi: 'Dụng Thần yếu ớt lại bị Nhật Thần xung phá thì khó tụ khí thành công, cần chờ thời điểm bồi bổ lại.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'NGUYET_PHA_BROKEN' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Chân Nguyệt Phá] Dụng Thần bị Nguyệt Kiến xung phá mà không được Nhật Thần sinh hợp hay phát động cứu giải: trong tháng hiện tại mục tiêu bị cản phá nặng, khó đạt kết quả.',
      actionableAdviceVi: 'Đợi qua hết tháng xung (xuất nguyệt) hoặc đợi ngày Hợp – Thực Phá hãy tái khởi động kế hoạch.',
      classicalSource: '增刪卜易 · 月將章第十六 · 月破章 (zh_liuyao_zeng_shan_bu_yi.md:210)',
      hanziOriginal: '月破而無日辰生合、又不動變者，目下終破。',
      hanViet: 'Nguyệt Phá nhi vô Nhật Thần sinh hợp, hựu bất động biến giả, mục hạ chung phá.',
      literalMeaningVi: 'Hào bị Nguyệt Phá mà không có Nhật Thần sinh hợp cứu trợ cũng không phát động thì trong tháng này khó thành.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'TRUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'NGUYET_PHA_RESCUED' },
      claimVi: '[Tăng San Bốc Dịch · Nguyệt Phá Hữu Cứu] Dụng Thần tuy gặp Nguyệt Phá nhưng được Nhật Thần sinh hợp hoặc tự phát động cứu giải: khó khăn chỉ là tạm thời trong tháng này, qua tháng hoặc gặp ngày Hợp sẽ lật ngược tình thế.',
      actionableAdviceVi: 'Kiên trì giữ vững khung kế hoạch, xử lý từng vướng mắc nhỏ và chuẩn bị tăng tốc vào ngày Hợp hoặc sang tiết khí mới.',
      classicalSource: '增刪卜易 · 月將章第十六 · 破而有救 (zh_liuyao_zeng_shan_bu_yi.md:210)',
      hanziOriginal: '月破得日辰生合，或動而化生，出月填實則成。',
      hanViet: 'Nguyệt Phá đắc Nhật Thần sinh hợp, hoặc động nhi hóa sinh, xuất nguyệt điền thực tắc thành.',
      literalMeaningVi: 'Tuy phạm Nguyệt Phá nhưng được Nhật Thần sinh hợp cứu giải thì ra khỏi tháng xung sẽ điền thực thành công.',
      classicalStatus: 'verified',
    },

    // ── 7. Tuần Không — Chân Không & Giả Không (5 rules) ────────────────────
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'TRUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic: 'TUAN_KHONG_GIA' },
      claimVi: '[Tăng San Bốc Dịch · Thế Lâm Giả Không] Hào Thế rơi vào Tuần Không nhưng đang vượng tướng, phát động hoặc được Nhật Nguyệt sinh phù (Giả Không): sự chậm trễ chỉ là tạm thời, đến ngày Xung Không hoặc Xuất Không sẽ ứng nghiệm.',
      actionableAdviceVi: 'Tiếp tục hoàn thiện công việc chuẩn bị; mốc triển khai thuận lợi nhất thường rơi vào ngày Xung hoặc tuần Giáp kế tiếp.',
      classicalSource: '增刪卜易 · 旬空章第二十六 (zh_liuyao_zeng_shan_bu_yi.md:230)',
      hanziOriginal: '旺不為空，動不為空，有日建動爻生扶者，亦不為空。',
      hanViet: 'Vượng bất vi Không, động bất vi Không, hữu Nhật Kiến động hào sinh phù giả, diệc bất vi Không.',
      literalMeaningVi: 'Hào vượng tướng, phát động hoặc được Nhật Kiến và hào động sinh trợ tuy lâm Tuần Không nhưng là Giả Không, xuất Không là thành.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic: 'TUAN_KHONG_CHAN' },
      claimVi: '[Tăng San Bốc Dịch · Thế Lâm Chân Không] Hào Thế lâm Tuần Không lại hưu tù thất lệnh, không có sinh phù (Chân Không): đương số chưa thực sự sẵn sàng hoặc điều kiện cốt lõi còn trống rỗng, khó triển khai thành công ngay.',
      actionableAdviceVi: 'Tạm dừng ý định mạo hiểm, quay lại xây dựng nền tảng kiến thức, tài chính và cam kết thực tế trước.',
      classicalSource: '增刪卜易 · 旬空章第二十六 · 真空論 (zh_liuyao_zeng_shan_bu_yi.md:230)',
      hanziOriginal: '休囚不動，又無生扶，乃真空也，到底成空。',
      hanViet: 'Hưu tù bất động, hựu vô sinh phù, nãi Chân Không dã, đáo để thành không.',
      literalMeaningVi: 'Hào suy yếu không động lại không được sinh trợ khi gặp Tuần Không là Chân Không, sự việc khó có thực chất.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'TRUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'TUAN_KHONG_GIA' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Giả Không Đợi Xuất Không] Dụng Thần gặp Giả Không: mục tiêu hoặc khoản lợi ích cầu hỏi là có thật nhưng chưa đến kỳ giải ngân; sẽ hiện thực hóa khi Xuất Không hoặc gặp ngày Xung Thực.',
      actionableAdviceVi: 'Giữ vững kiên nhẫn và theo dõi lịch trình thanh toán/phản hồi vào tuần tới thay vì nóng vội hủy bỏ.',
      classicalSource: '增刪卜易 · 旬空章第二十六 (zh_liuyao_zeng_shan_bu_yi.md:230)',
      hanziOriginal: '用神旺相逢空，出空沖空之日必成。',
      hanViet: 'Dụng Thần vượng tướng phùng Không, xuất Không xung Không chi nhật tất thành.',
      literalMeaningVi: 'Dụng Thần vượng tướng gặp Tuần Không thì đến ngày Xuất Không hoặc Xung Không nhất định thành sự.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'TUAN_KHONG_CHAN' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Chân Không] Dụng Thần rơi vào Chân Không (suy yếu, tĩnh và vô trợ trong Tuần Không): cơ hội hoặc lời hứa lợi ích trước mắt mang tính hư ảo, khó thu được kết quả thực tế.',
      actionableAdviceVi: 'Không đặt cược vốn lớn vào cơ hội này; yêu cầu tài sản bảo chứng rõ ràng hoặc chuyển sang dự án khác.',
      classicalSource: '增刪卜易 · 旬空章第二十六 · 真空論 (zh_liuyao_zeng_shan_bu_yi.md:230)',
      hanziOriginal: '用神真空，所求多屬畫餅，難見實效。',
      hanViet: 'Dụng Thần Chân Không, sở cầu đa thuộc họa bính, nan kiến thực hiệu.',
      literalMeaningVi: 'Dụng Thần gặp Chân Không thì điều mong cầu dễ chỉ là bánh vẽ, khó thấy hiệu quả thực chất.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'UNG', diagnostic: 'TUAN_KHONG_CHAN' },
      claimVi: '[Tăng San Bốc Dịch · Hào Ứng Chân Không] Hào Ứng rơi vào Chân Không: phía đối tác hoặc đối tượng được hỏi chưa có ý định thực tâm hoặc chưa đủ năng lực thực hiện lời hứa.',
      actionableAdviceVi: 'Không vội tin vào cam kết miệng; hãy kiểm chứng năng lực pháp lý và tài chính thực tế của đối phương.',
      classicalSource: '增刪卜易 · 旬空章第二十六 (zh_liuyao_zeng_shan_bu_yi.md:230)',
      hanziOriginal: '應落真空，彼心不實，難以憑信。',
      hanViet: 'Ứng lạc Chân Không, bỉ tâm bất thực, nan dĩ bằng tín.',
      literalMeaningVi: 'Hào Ứng rơi vào Chân Không báo hiệu phía đối phương thiếu thực chất hoặc chưa chắc chắn, khó tin cậy ngay.',
      classicalStatus: 'verified',
    },

    // ── 8. Hào Động — Hóa Tiến/Thoái, Hồi Đầu Sinh/Khắc, Hóa Mộ/Tuyệt & Động Tán (7 rules) ──
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'HOA_TIEN_THAN' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Hóa Tiến Thần] Dụng Thần phát động hóa Tiến Thần (Hợi hóa Tý, Dần hóa Mão, Tỵ hóa Ngọ, Thân hóa Dậu, Sửu hóa Thìn, Thìn hóa Mùi, Mùi hóa Tuất, Tuất hóa Sửu): sự việc có đà tăng trưởng đều đặn, càng về sau càng thuận.',
      actionableAdviceVi: 'Tự tin đẩy mạnh tiến độ theo lộ trình dài hạn vì xu hướng phát triển đang đi lên vững chắc.',
      classicalSource: '增刪卜易 · 進神退神章 (zh_liuyao_zeng_shan_bu_yi.md:206)',
      hanziOriginal: '化進神者，如春木之向榮，漸進而旺。',
      hanViet: 'Hóa Tiến Thần giả, như xuân mộc chi hướng vinh, tiệm tiến nhi vượng.',
      literalMeaningVi: 'Hào động hóa Tiến Thần ví như cây mùa xuân vươn chồi, từng bước tiến lên ngày càng thịnh vượng.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'DUNG_THAN', diagnostic: 'HOA_THOAI_THAN' },
      claimVi: '[Tăng San Bốc Dịch · Dụng Thần Hóa Thoái Thần] Dụng Thần phát động hóa Thoái Thần: động lực tăng trưởng có dấu hiệu giảm dần theo thời gian, kết quả thực tế thường thấp hơn kỳ vọng ban đầu.',
      actionableAdviceVi: 'Chốt lời sớm, thu gọn quy mô chi phí cố định và không nên kỳ vọng tăng trưởng đột biến ở chặng cuối.',
      classicalSource: '增刪卜易 · 進神退神章 (zh_liuyao_zeng_shan_bu_yi.md:206)',
      hanziOriginal: '化退神者，如秋草之漸衰，日退一日。',
      hanViet: 'Hóa Thoái Thần giả, như thu thảo chi tiệm suy, nhật thoái nhất nhật.',
      literalMeaningVi: 'Hào động hóa Thoái Thần như cỏ mùa thu suy dần, mỗi ngày một giảm lực nên cần biết điểm dừng.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'menh',
      polarity: 'CAT',
      when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic: 'HOA_HOI_DAU_SINH' },
      claimVi: '[Tăng San Bốc Dịch · Hào Thế Hóa Hồi Đầu Sinh] Hào Thế phát động biến xuất Hồi Đầu Sinh: quyết định chuyển mình của đương số trực tiếp tạo ra nguồn hậu thuẫn nuôi dưỡng ngược lại bản thân.',
      actionableAdviceVi: 'Kiên định thực hiện bước chuyển đổi đã chọn vì hệ quả trung – dài hạn mang lại sự nâng đỡ rõ rệt.',
      classicalSource: '增刪卜易 · 卦變生克墓絕章第二十四 (zh_liuyao_zeng_shan_bu_yi.md:226)',
      hanziOriginal: '世爻發動化回頭生，諸事得助而吉。',
      hanViet: 'Thế hào phát động hóa Hồi Đầu Sinh, chư sự đắc trợ nhi cát.',
      literalMeaningVi: 'Hào Thế phát động biến ra hào sinh ngược lại mình là tượng chuyển biến mang lại hậu thuẫn cát lợi.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic: 'HOA_HOI_DAU_KHAC' },
      claimVi: '[Tăng San Bốc Dịch · Hào Thế Hóa Hồi Đầu Khắc] Hào Thế phát động hóa Hồi Đầu Khắc: hành động nóng vội hiện tại dễ tạo ra hệ lụy phản ngược gây bất lợi cho chính bản thân ở chặng sau.',
      actionableAdviceVi: 'Dừng lại rà soát toàn bộ rủi ro pháp lý, tài chính và điều chỉnh phương án trước khi triển khai.',
      classicalSource: '增刪卜易 · 卦變生克墓絕章第二十四 (zh_liuyao_zeng_shan_bu_yi.md:226)',
      hanziOriginal: '世爻化回頭克，乃自招其損，宜慎行止。',
      hanViet: 'Thế hào hóa Hồi Đầu Khắc, nãi tự chiêu kỳ tổn, nghi thận hành chỉ.',
      literalMeaningVi: 'Hào Thế biến ra hào khắc ngược lại mình là dấu hiệu tự chuốc lấy thiệt hại, cần cực kỳ thận trọng.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'dien',
      polarity: 'TRUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'MOVING', diagnostic: 'HOA_MO' },
      claimVi: '[Tăng San Bốc Dịch · Hào Động Hóa Mộ Khố] Trong quẻ có hào động hóa nhập Mộ Khố: nguồn lực hoặc diễn biến đang tạm thời bị giam hãm, trì hoãn trong trạng thái chờ ngày Xung Khai Mộ mới thông suốt.',
      actionableAdviceVi: 'Kiên nhẫn giải quyết nút thắt thủ tục, tồn kho hoặc pháp lý; tránh nóng vội đốt cháy giai đoạn.',
      classicalSource: '增刪卜易 · 卦變生克墓絕章第二十四 · 生旺墓絕章 (zh_liuyao_zeng_shan_bu_yi.md:226-232)',
      hanziOriginal: '動爻化墓，如物入庫，必待沖開方能施用。',
      hanViet: 'Động hào hóa Mộ, như vật nhập khố, tất đãi xung khai phương năng thi dụng.',
      literalMeaningVi: 'Hào động hóa Mộ giống như vật cất vào kho kín, cần chờ ngày xung mở Mộ Khố mới phát huy tác dụng.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'MOVING', diagnostic: 'HOA_TUYET' },
      claimVi: '[Tăng San Bốc Dịch · Hào Động Hóa Tuyệt] Hào phát động hóa vào đất Tuyệt: sức bền của phương án đang suy giảm nhanh, dễ đứt gãy giữa chừng nếu không có Nhật Nguyệt sinh phù kịp thời.',
      actionableAdviceVi: 'Chuẩn bị phương án dự phòng sớm và giới hạn mức tổn thất tối đa (stop-loss) cho kế hoạch hiện tại.',
      classicalSource: '增刪卜易 · 卦變生克墓絕章第二十四 (zh_liuyao_zeng_shan_bu_yi.md:226)',
      hanziOriginal: '動爻化絕，氣數將盡，若無生扶難久。',
      hanViet: 'Động hào hóa Tuyệt, khí số tương tận, nhược vô sinh phù nan cửu.',
      literalMeaningVi: 'Hào động hóa Tuyệt là dấu hiệu khí lực cạn dần, không có trợ lực bổ sung thì khó duy trì bền lâu.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'thien_di',
      polarity: 'HUNG',
      when: { op: 'liuyao_line_diagnostic', target: 'MOVING', diagnostic: 'DONG_TAN' },
      claimVi: '[Tăng San Bốc Dịch · Hào Động Phùng Xung Tán] Hào động suy yếu lại bị Nhật Thần xung thành Động Tán: nỗ lực phát động bị phân tán giữa chừng, khó tụ lực để tạo ra bước ngoặt như dự tính.',
      actionableAdviceVi: 'Thu gọn mục tiêu lại một đầu việc trọng tâm nhất và tránh dàn trải nguồn lực trong giai đoạn này.',
      classicalSource: '增刪卜易 · 動散章第二十三 (zh_liuyao_zeng_shan_bu_yi.md:224)',
      hanziOriginal: '休囚之動爻，日辰沖之為沖散，雖動猶靜。',
      hanViet: 'Hưu tù chi động hào, Nhật Thần xung chi vi Xung Tán, tuy động do tĩnh.',
      literalMeaningVi: 'Hào động đang suy yếu mà gặp Nhật Thần xung kích thành Xung Tán, tuy động nhưng lực đã tan rã.',
      classicalStatus: 'verified',
    },

    // ── 9. Lục Hợp · Lục Xung · Phản Ngâm · Phục Ngâm · Du Hồn · Quy Hồn (10 rules) ──
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'CAT',
      when: { op: 'liuyao_hexagram_flag', flag: 'QUE_LUC_HOP' },
      claimVi: '[Tăng San Bốc Dịch · Quẻ Lục Hợp] Bản Quái thuộc Quẻ Lục Hợp (ba cặp hào nội ngoại tương hợp): chủ sự gắn kết hài hòa, đàm phán dễ tìm được tiếng nói chung và thuận lợi cho hôn nhân, hợp tác dài hạn.',
      actionableAdviceVi: 'Tận dụng bầu không khí thiện chí để chốt thỏa thuận dài hạn, tuy nhiên nếu đang muốn chấm dứt rắc rối thì cần kiên nhẫn gỡ dần.',
      classicalSource: '增刪卜易 · 六合章第十九 (zh_liuyao_zeng_shan_bu_yi.md:216)',
      hanziOriginal: '凡得六合卦，諸占皆吉，主和合久遠。',
      hanViet: 'Phàm đắc Lục Hợp quái, chư chiêm giai cát, chủ hòa hợp cửu viễn.',
      literalMeaningVi: 'Gieo được quẻ Lục Hợp chủ về sự hòa hợp, gắn bó lâu bền và thuận lợi cho các việc cầu thành, cầu hợp.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'thien_di',
      polarity: 'TRUNG',
      when: { op: 'liuyao_hexagram_flag', flag: 'QUE_LUC_XUNG' },
      claimVi: '[Tăng San Bốc Dịch · Quẻ Lục Xung] Bản Quái thuộc Quẻ Lục Xung (ba cặp hào nội ngoại tương xung): cục diện biến động nhanh, khó giữ nguyên trạng lâu; lợi cho việc thoát khỏi rắc rối nhưng bất lợi cho việc cần ổn định lâu dài.',
      actionableAdviceVi: 'Nếu muốn dứt điểm vướng mắc hoặc cắt lỗ thì hành động dứt khoát; nếu muốn hợp tác dài lâu thì cần gia cố cam kết chặt chẽ.',
      classicalSource: '增刪卜易 · 六沖章第二十 (zh_liuyao_zeng_shan_bu_yi.md:218)',
      hanziOriginal: '六沖卦，吉事易散，凶事易解。',
      hanViet: 'Lục Xung quái, cát sự dị tán, hung sự dị giải.',
      literalMeaningVi: 'Quẻ Lục Xung khiến việc tốt dễ phân tán nếu thiếu nền tảng, nhưng việc xấu hay kiện tụng bệnh tật lại dễ tan giải nhanh.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: { op: 'liuyao_hexagram_flag', flag: 'HOA_LUC_HOP' },
      claimVi: '[Tăng San Bốc Dịch · Biến Quái Thành Lục Hợp] Quẻ biến hóa thành Quẻ Lục Hợp: dù quá trình khởi đầu có thể còn nhiều ý kiến khác biệt, kết cục cuối cùng vẫn hướng về sự đồng thuận và gắn kết bền chặt.',
      actionableAdviceVi: 'Kiên trì thương lượng trên tinh thần cùng có lợi vì xu thế cuối cùng sẽ hội tụ về điểm chung.',
      classicalSource: '增刪卜易 · 六合章第十九 (zh_liuyao_zeng_shan_bu_yi.md:216)',
      hanziOriginal: '卦變六合，事終和諧而有成。',
      hanViet: 'Quái biến Lục Hợp, sự chung hòa hài nhi hữu thành.',
      literalMeaningVi: 'Bản Quái biến sang Biến Quái Lục Hợp báo hiệu kết cục hài hòa và đi đến thỏa thuận trọn vẹn.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'phu_the',
      polarity: 'HUNG',
      when: { op: 'liuyao_hexagram_flag', flag: 'HOA_LUC_XUNG' },
      claimVi: '[Tăng San Bốc Dịch · Biến Quái Thành Lục Xung] Quẻ biến hóa thành Quẻ Lục Xung: tiến trình càng đi về cuối càng dễ phát sinh bất đồng hoặc chia tách nếu không chủ động giữ nhịp đối thoại.',
      actionableAdviceVi: 'Thiết lập điều khoản giải quyết tranh chấp rõ ràng ngay từ đầu và tránh để mâu thuẫn nhỏ tích tụ đến phút cuối.',
      classicalSource: '增刪卜易 · 六沖章第二十 (zh_liuyao_zeng_shan_bu_yi.md:218)',
      hanziOriginal: '卦變六沖，先合後離，凡事防終局生變。',
      hanViet: 'Quái biến Lục Xung, tiên hợp hậu ly, phàm sự phòng chung cục sinh biến.',
      literalMeaningVi: 'Quẻ biến hóa Lục Xung là tượng trước hòa sau tán, cần đề phòng biến cố bất ngờ vào giai đoạn kết thúc.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'liuyao_hexagram_flag', flag: 'XUNG_HOA_HOP' },
      claimVi: '[Tăng San Bốc Dịch · Xung Trung Phùng Hợp] Bản Quái Lục Xung biến thành Biến Quái Lục Hợp (Xung Hóa Hợp): tình thế ban đầu đầy xung đột, bế tắc nhưng về sau được hóa giải bất ngờ, chuyển nguy thành an.',
      actionableAdviceVi: 'Không nản lòng trước khó khăn khởi đầu; hãy chủ động đề xuất giải pháp dung hòa để mở khóa bước ngoặt tích cực.',
      classicalSource: '增刪卜易 · 六合章第十九 · 沖中逢合 (zh_liuyao_zeng_shan_bu_yi.md:216-218)',
      hanziOriginal: '六沖變六合，先難後易，散而復聚之象。',
      hanViet: 'Lục Xung biến Lục Hợp, tiên nan hậu dị, tán nhi phục tụ chi tượng.',
      literalMeaningVi: 'Lục Xung biến sang Lục Hợp là tượng trước khó sau dễ, chuyện tưởng tan vỡ lại có cơ hội tái hợp thành công.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tai',
      polarity: 'HUNG',
      when: { op: 'liuyao_hexagram_flag', flag: 'HOP_HOA_XUNG' },
      claimVi: '[Tăng San Bốc Dịch · Hợp Xứ Phùng Xung] Bản Quái Lục Hợp biến thành Biến Quái Lục Xung (Hợp Hóa Xung): khởi đầu tưởng chừng suôn sẻ đồng thuận nhưng về sau dễ đổ vỡ hợp đồng hoặc đổi ý phút chót.',
      actionableAdviceVi: 'Không chủ quan khi mới đạt thỏa thuận miệng; cần ký kết văn bản ràng buộc chặt và thu tiền theo từng giai đoạn.',
      classicalSource: '增刪卜易 · 六沖章第二十 · 合處逢沖 (zh_liuyao_zeng_shan_bu_yi.md:216-218)',
      hanziOriginal: '六合變六沖，先易後難，成而復敗之象。',
      hanViet: 'Lục Hợp biến Lục Xung, tiên dị hậu nan, thành nhi phục bại chi tượng.',
      literalMeaningVi: 'Lục Hợp biến sang Lục Xung là tượng trước dễ sau khó, dễ phát sinh rạn nứt sau khi đã thỏa thuận.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'thien_di',
      polarity: 'HUNG',
      when: { op: 'liuyao_hexagram_flag', flag: 'PHAN_NGAM' },
      claimVi: '[Tăng San Bốc Dịch · Quẻ Phản Ngâm] Quẻ xuất hiện thế Phản Ngâm (Bản Quái và Biến Quái tương xung đảo ngược): sự việc lặp đi lặp lại, tiến thoái lưỡng nan, dễ đổi kế hoạch nhiều lần hoặc phải đi lại hai lượt mới xong.',
      actionableAdviceVi: 'Chuẩn bị tâm thế kiên nhẫn cho phương án dự phòng, kiểm tra kỹ hợp đồng để tránh phải sửa đi sửa lại nhiều lần.',
      classicalSource: '增刪卜易 · 反伏章第二十五 (zh_liuyao_zeng_shan_bu_yi.md:122,228)',
      hanziOriginal: '卦逢反吟，主事反復不定，去而復返。',
      hanViet: 'Quái phùng Phản Ngâm, chủ sự phản phúc bất định, khứ nhi phục phản.',
      literalMeaningVi: 'Gặp quẻ Phản Ngâm báo hiệu diễn biến đảo chiều lặp đi lặp lại, đi rồi lại quay về điểm cũ.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: { op: 'liuyao_hexagram_flag', flag: 'PHUC_NGAM' },
      claimVi: '[Tăng San Bốc Dịch · Quẻ Phục Ngâm] Quẻ xuất hiện thế Phục Ngâm (hào biến lặp lại địa chi ngũ hành của hào gốc): tình thế trì trệ, giậm chân tại chỗ, nội tâm lo âu rên rỉ vì tiến độ bị níu kéo chậm chạp.',
      actionableAdviceVi: 'Giữ bình tĩnh, không cưỡng ép tiến độ nhanh trong lúc bế tắc; tập trung tháo gỡ từng nút thắt gốc rễ.',
      classicalSource: '增刪卜易 · 反伏章第二十五 (zh_liuyao_zeng_shan_bu_yi.md:127,228)',
      hanziOriginal: '卦之伏吟，主淹留呻吟，遲滯不前。',
      hanViet: 'Quái chi Phục Ngâm, chủ yêm lưu thân ngâm, trì trệ bất tiền.',
      literalMeaningVi: 'Quẻ Phục Ngâm chủ về sự kéo dài trì trệ, khó tiến nhanh và dễ gây tâm lý mệt mỏi chờ đợi.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'thien_di',
      polarity: 'TRUNG',
      when: { op: 'liuyao_hexagram_flag', flag: 'DU_HON' },
      claimVi: '[Tăng San Bốc Dịch · Quẻ Du Hồn] Bản Quái thuộc tám quẻ Du Hồn: tâm trí còn đang dao động chưa định hướng cố định, rất hợp cho việc khảo sát, du lịch hoặc thăm dò thị trường nhưng chưa chín muồi để an cư cố định.',
      actionableAdviceVi: 'Dành thêm thời gian thu thập dữ liệu thực tế trước khi đưa ra cam kết ràng buộc dài hạn.',
      classicalSource: '增刪卜易 · 八宮圖第三 · 遊魂卦 (zh_liuyao_zeng_shan_bu_yi.md:182)',
      hanziOriginal: '遊魂卦主行止不定，宜動不宜靜守。',
      hanViet: 'Du Hồn quái chủ hành chỉ bất định, nghi động bất nghi tĩnh thủ.',
      literalMeaningVi: 'Quẻ Du Hồn biểu thị trạng thái dịch chuyển, tâm ý chưa an định một chỗ, hợp khảo sát hơn là cố thủ.',
      classicalStatus: 'verified',
    },
    {
      stratum: 1,
      domain: 'dien',
      polarity: 'CAT',
      when: { op: 'liuyao_hexagram_flag', flag: 'QUY_HON' },
      claimVi: '[Tăng San Bốc Dịch · Quẻ Quy Hồn] Bản Quái thuộc tám quẻ Quy Hồn: tâm thế hướng về sự ổn định, quy tụ về gốc rễ gia đình hoặc trụ sở chính; rất thuận lợi cho việc hồi hương, an cư và củng cố hậu phương.',
      actionableAdviceVi: 'Ưu tiên ổn định tổ ấm, kiện toàn bộ máy nội bộ và thu hồi nguồn lực về mảng kinh doanh cốt lõi.',
      classicalSource: '增刪卜易 · 八宮圖第三 · 歸魂卦 (zh_liuyao_zeng_shan_bu_yi.md:182)',
      hanziOriginal: '歸魂卦主收斂歸宗，宜靜守不宜遠行。',
      hanViet: 'Quy Hồn quái chủ thu liễm quy tông, nghi tĩnh thủ bất nghi viễn hành.',
      literalMeaningVi: 'Quẻ Quy Hồn chủ về sự quy tụ về nhà, an cư lạc nghiệp và giữ vững nền tảng sẵn có.',
      classicalStatus: 'verified',
    },
  ];

  return [...raw, ...canonicalClassics, ...expandedLiuyaoDiagnostics].map((r, i) => ({

    id: `VM-LY-${String(i + 1).padStart(3, '0')}`,
    silo: 'liuyao',
    ...r,
  }));
}
