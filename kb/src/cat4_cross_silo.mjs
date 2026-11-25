/**
 * Category 4: Giao Thoa Song Kiếm Tử Vi × Bát Tự (`silo: "cross"`, 48 Rules)
 * Signature Intellectual Moat of VẬN MỆNH:
 * Cross-validating Tử Vi Palace Archetypes with Quantitative Bát Tự Strength & Điều Hậu.
 */

export function buildCat4CrossSiloRules() {
  const raw = [
    // ── A. Tài Bạch & Điền Sản: Khả Năng Gánh Lộc vs Phú Ốc Bần Nhân (12 rules) ─
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Vũ Khúc', palace: 'Tài Bạch', levels: ['Miếu', 'Vượng'] },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Vũ Khúc miếu vượng thủ Tài Bạch gặp Bát Tự Thân Vượng: vừa có nhạy bén thương trường vừa đủ nội lực nắm giữ quy mô vốn lớn.',
      actionableAdviceVi: 'Mạnh dạn mở rộng sản xuất kinh doanh cốt lõi và nắm quyền kiểm soát tài chính trực tiếp.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Giao Thoa Vũ Khúc Tài Tinh & Thân Vượng Đảm Tài',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Tài Bạch' },
              { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Tài Bạch' },
              { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch' },
            ],
          },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Giao Thoa Cảnh Báo] Cung Tài Bạch hội Tài/Lộc tinh sáng nhưng Bát Tự Thân Nhược ("Phú ốc bần nhân"): dòng tiền qua tay lớn song tự gồng gánh đòn bẩy rất dễ quá tải.',
      actionableAdviceVi: 'Chuyển từ tự vận hành một mình sang mô hình liên doanh cổ phần (dùng Tỷ Kiếp trợ thân) và nói không với vay nợ lãi suất cao.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Đối Chiếu Lộc Tinh Tử Vi & Tài Đa Thân Nhược Tử Bình',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thiên Phủ', palace: 'Tài Bạch', levels: ['Miếu', 'Vượng'] },
          {
            op: 'or',
            args: [
              { op: 'bazi_strength_is', value: 'THAN_VUONG' },
              { op: 'bazi_strength_is', value: 'CAN_BANG' },
            ],
          },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Kho tàng Thiên Phủ miếu vượng tại Tài Bạch kết hợp Bát Tự cân bằng/thân vượng tạo khả năng tích sản bền vững qua nhiều chu kỳ kinh tế.',
      actionableAdviceVi: 'Thiết lập danh mục tích lũy dài hạn (bất động sản dòng tiền, trái phiếu chuẩn, cổ phiếu đầu ngành) phát huy lãi kép.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Giao Thoa Nam Đẩu Tài Khố & Khí Mạch Tử Bình',
    },
    {
      stratum: 2,
      domain: 'dien',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Điền Trạch', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Thiên Phủ', palace: 'Điền Trạch', levels: ['Miếu', 'Vượng'] },
            ],
          },
          { op: 'day_stem_in', stems: [4, 5] },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Điền Trạch có Thái Âm/Thiên Phủ miếu vượng đi cùng Nhật chủ Mậu/Kỷ Thổ thân vượng: duyên nợ sâu dày với đất đai và bất động sản giá trị thực.',
      actionableAdviceVi: 'Ưu tiên nắm giữ quỹ đất sạch pháp lý rõ ràng làm trụ cột bảo toàn gia sản truyền đời.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Giao Thoa Điền Sản Tinh & Nhật Chủ Hậu Thổ',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Phá Quân', palace: 'Tài Bạch', levels: ['Hãm'] },
              { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Tài Bạch' },
            ],
          },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Giao Thoa Cảnh Báo] Tài Bạch gặp Phá Quân hãm hoặc Địa Kiếp đồng thời Bát Tự Thân Nhược: sức chịu đựng thanh khoản mỏng trước các cú sốc thị trường.',
      actionableAdviceVi: 'Giữ tối thiểu 50% tài sản ở kênh tiết kiệm an toàn tuyệt đối và không bao giờ bảo lãnh vay vốn cho bên thứ ba.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Phòng Hộ Hao Tinh Tử Vi & Thân Nhược Bát Tự',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thiên Mã', palace: 'Tài Bạch' },
          { op: 'bazi_has_ten_god', tenGod: 'Thiên Tài' },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Thiên Mã tam phương Tài Bạch cộng hưởng Thiên Tài Thân Vượng trong Bát Tự: nhạy bén vượt trội với thương mại xuyên vùng và phân bổ vốn cơ động.',
      actionableAdviceVi: 'Phát triển mô hình kinh doanh xuất nhập khẩu, chuỗi phân phối hoặc đầu tư đa thị trường.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Dịch Mã Thương Mại & Thiên Tài Cách',
    },
    {
      stratum: 3,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'derived_node', nodeId: 'VM-CC-037' },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Đỉnh Cao Giao Thoa] Song Lộc Triều Viên ở Tử Vi được nâng đỡ bởi nền Bát Tự Thân Vượng tạo nên cấu trúc tài chính vừa dồi dào cơ hội vừa vững tay chèo.',
      actionableAdviceVi: 'Xây dựng quỹ đầu tư bài bản kết hợp đóng góp phúc lợi xã hội để duy trì phúc lộc trường cửu.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Song Lộc Triều Viên × Thân Cường Thắng Tài',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Cự Môn', palace: 'Tài Bạch' },
          {
            op: 'or',
            args: [
              { op: 'bazi_has_ten_god', tenGod: 'Thực Thần' },
              { op: 'bazi_has_ten_god', tenGod: 'Thương Quan' },
            ],
          },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Cự Môn tại trục Tài Bạch đồng điệu Thực Thương sinh Tài trong Bát Tự: biến năng lực diễn thuyết, giảng dạy và tư vấn chuyên sâu thành nguồn thu bền vững.',
      actionableAdviceVi: 'Đóng gói tri thức thành khóa học, bản quyền nội dung hoặc dịch vụ tư vấn chuyên gia độc lập.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Khẩu Thiệt Sinh Tài × Thực Thương Sinh Tài',
    },
    {
      stratum: 2,
      domain: 'dien',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Phá Quân', palace: 'Điền Trạch' },
          { op: 'month_branch_in', branches: [11, 0, 1] },
        ],
      },
      claimVi: '[Giao Thoa Điều Hậu] Phá Quân Thủy tinh nhập Điền Trạch gặp Bát Tự sinh mùa Đông thủy hàn: nhà ở cần đặc biệt chú trọng chống thấm ẩm, hệ thống thoát nước và đón nắng ấm.',
      actionableAdviceVi: 'Ưu tiên chọn căn hộ tầng trung - cao hướng Nam/Đông Nam thoáng khí và kiểm tra kỹ đường ống nước trước khi mua.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Điền Trạch Thủy Tinh × Đông Lệnh Hàn Thấp',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Tài Bạch', levels: ['Miếu', 'Vượng'] },
          { op: 'day_stem_in', stems: [6, 7] },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Thái Âm Thủy tinh miếu vượng tại Tài Bạch tương ứng Nhật chủ Canh/Tân Kim ("Kim bạch Thủy thanh"): tư duy định lượng tài chính tinh tế, minh bạch.',
      actionableAdviceVi: 'Rất hợp quản lý danh mục đầu tư định lượng, phân tích tài chính hoặc thẩm định giá trị doanh nghiệp.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thái Âm Phú Tinh × Kim Bạch Thủy Thanh',
    },
    {
      stratum: 2,
      domain: 'tai',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
          { op: 'bazi_has_ten_god', tenGod: 'Kiếp Tài' },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Giao Thoa Tinh Chỉnh] Mệnh Tử Vi đắc Hóa Lộc dễ kiếm tiền nhưng Bát Tự Thân Vượng lộ Kiếp Tài cảnh báo bạn bè/đối tác dễ vay mượn hoặc chia sẻ lợi nhuận thiếu cân xứng.',
      actionableAdviceVi: 'Dùng hợp đồng cổ đông rõ ràng ngay từ ngày đầu và chuyển dòng tiền dư sang tài sản đứng tên dài hạn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Hóa Lộc Nhập Mệnh × Kiếp Tài Phân Lộc',
    },
    {
      stratum: 2,
      domain: 'dien',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Điền Trạch', levels: ['Miếu', 'Vượng'] },
          { op: 'month_branch_in', branches: [11, 0, 1] },
        ],
      },
      claimVi: '[Song Kiếm Điều Hậu] Bát Tự sinh mùa Đông cần Hỏa giải hàn lại được Thái Dương miếu vượng chiếu cung Điền Trạch: ngôi nhà ngập nắng ấm chính là phong thủy trợ vận tự nhiên tốt nhất.',
      actionableAdviceVi: 'Chọn không gian sống và phòng làm việc ngập ánh sáng tự nhiên ban ngày để bổ trợ dương khí cho toàn cục.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Nhật Chiếu Gia Trạch × Đông Hàn Dụng Bính',
    },

    // ── B. Quan Lộc & Bản Lĩnh Lãnh Đạo: Quyền Sát vs Nội Lực (12 rules) ──
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thất Sát', palace: 'Quan Lộc', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Phá Quân', palace: 'Quan Lộc', levels: ['Miếu', 'Vượng'] },
            ],
          },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Tướng tinh Thất Sát/Phá Quân miếu vượng ở Quan Lộc đi cùng Bát Tự Thân Vượng: đủ cả khí phách lẫn sức bền để dẫn dắt cải tổ quy mô lớn.',
      actionableAdviceVi: 'Đảm nhận các dự án tiên phong mở thị trường hoặc tái cấu trúc doanh nghiệp trong giai đoạn chuyển mình.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Tướng Tinh Đắc Vị × Thân Cường Chế Sát',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Thất Sát', palace: 'Quan Lộc' },
              { op: 'star_in_palace', star: 'Phá Quân', palace: 'Quan Lộc' },
              { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Quan Lộc' },
            ],
          },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Giao Thoa Tiết Chế] Cung Quan Lộc mang bộ sao xung kích mạnh nhưng Bát Tự Thân Nhược: khát vọng nghề nghiệp cao song thể lực và hậu thuẫn cần được bảo toàn khôn ngoan.',
      actionableAdviceVi: 'Chiến thắng bằng trí tuệ quy trình, công cụ tự động hóa và chuyên môn sắc bén thay vì lao lực đối đầu trực diện.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Quyền Sát Tử Vi × Thân Nhược Dụng Ấn',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Tử Vi', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'bazi_has_ten_god', tenGod: 'Chính Quan' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Đế tinh Tử Vi miếu vượng tọa Mệnh đồng thanh tương ứng với Chính Quan trong Bát Tự: phong thái quản trị chính danh, chuẩn mực và giàu uy tín định chế.',
      actionableAdviceVi: 'Xây dựng lộ trình lãnh đạo bền vững trong các tập đoàn chuẩn mực, cơ quan quản lý hoặc tổ chức học thuật lớn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Đế Tinh Tử Vi × Chính Quan Quý Khí',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thiên Cơ', palace: 'Quan Lộc', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Thiên Lương', palace: 'Quan Lộc', levels: ['Miếu', 'Vượng'] },
            ],
          },
          {
            op: 'or',
            args: [
              { op: 'bazi_has_ten_god', tenGod: 'Chính Ấn' },
              { op: 'bazi_has_ten_god', tenGod: 'Thiên Ấn' },
            ],
          },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Mưu tinh/Ấm tinh Thiên Cơ - Thiên Lương cư Quan Lộc hội Ấn Tinh Bát Tự: chiều sâu học thuật kết hợp tư duy hệ thống tạo nên bậc cố vấn chiến lược uyên bác.',
      actionableAdviceVi: 'Tập trung nghiên cứu kiến trúc hệ thống, y giáo, hoạch định chính sách hoặc đào tạo chuyên gia.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Cơ Lương Thiện Ấm × Ấn Tinh Văn Chương',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Quan Lộc' },
          { op: 'bazi_has_ten_god', tenGod: 'Chính Ấn' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Hóa Khoa tại Quan Lộc cộng hưởng Chính Ấn Bát Tự bảo chứng cho danh tiếng học thuật trong sáng, bằng cấp thực chất và uy tín chuyên ngành vững chắc.',
      actionableAdviceVi: 'Phát triển sự nghiệp gắn liền với xuất bản khoa học, tiêu chuẩn chất lượng hoặc giảng dạy đại học/chuyên sâu.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Hóa Khoa Đệ Nhất Giải Thần × Chính Ấn',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Quan Lộc' },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Hóa Quyền tọa Quan Lộc được hậu thuẫn bởi Bát Tự Thân Vượng trao năng lực thực thi quyết liệt, nói đi đôi với làm và kiểm soát tiến độ xuất sắc.',
      actionableAdviceVi: 'Trực tiếp cầm trịch các dự án trọng điểm nhưng nhớ mở không gian sáng tạo cho cấp dưới phát triển.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Hóa Quyền Chưởng Ấn × Thân Vượng',
    },
    {
      stratum: 3,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'derived_node', nodeId: 'VM-CC-001' },
          {
            op: 'or',
            args: [
              { op: 'bazi_strength_is', value: 'THAN_VUONG' },
              { op: 'bazi_strength_is', value: 'CAN_BANG' },
            ],
          },
        ],
      },
      claimVi: '[Đỉnh Cao Giao Thoa] Cách cục Tử Phủ Vũ Tướng hội đủ trên lá số Tử Vi lại gặp Bát Tự vượng/cân bằng: hội tụ trọn vẹn thiên thời cấu trúc và nội lực thực thi đường dài.',
      actionableAdviceVi: 'Kiên định xây dựng tổ chức có giá trị bền vững hàng chục năm thay vì hài lòng với thành công ngắn hạn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Tử Phủ Vũ Tướng × Trung Hòa Cường Kiện',
    },
    {
      stratum: 3,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'derived_node', nodeId: 'VM-CC-011' },
          {
            op: 'or',
            args: [
              { op: 'bazi_has_ten_god', tenGod: 'Chính Ấn' },
              { op: 'bazi_has_ten_god', tenGod: 'Thực Thần' },
            ],
          },
        ],
      },
      claimVi: '[Đỉnh Cao Giao Thoa] Cơ Nguyệt Đồng Lương ở Tử Vi kết hợp Ấn/Thực trong Bát Tự khắc họa mẫu trí thức kỹ trị điềm đạm, tinh thông quy chuẩn và giàu phúc khí.',
      actionableAdviceVi: 'Phát huy tối đa sở trường thiết kế quy trình, nghiên cứu chuyên sâu và quản trị tri thức trong các tổ chức lớn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Cơ Nguyệt Đồng Lương × Văn Tinh Thực Ấn',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Quan Lộc' },
          { op: 'bazi_has_ten_god', tenGod: 'Thương Quan' },
        ],
      },
      claimVi: '[Giao Thoa Cảnh Báo] Quan Lộc có Hóa Kỵ đồng thời Bát Tự lộ Thương Quan: tài năng chuyên môn sắc sảo nhưng thẳng tính phản biện dễ gây va chạm với cấp quản lý bảo thủ.',
      actionableAdviceVi: 'Chọn môi trường trọng thực tài kỹ thuật (R&D, công nghệ, tự doanh chuyên môn) thay vì môi trường nặng lễ nghi hành chính.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Quan Lộc Hóa Kỵ × Thương Quan Kiến Quan',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'day_stem_in', stems: [2, 3] },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Thái Dương miếu vượng thủ Mệnh đồng khí Nhật chủ Bính/Đinh Hỏa: chính trực, truyền cảm hứng mạnh mẽ và tự nhiên trở thành tâm điểm dẫn dắt.',
      actionableAdviceVi: 'Duy trì sự lắng nghe điềm tĩnh để nguồn năng lượng nhiệt huyết lan tỏa bền bỉ mà không gây chói gắt.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Nhật Tinh Quang Minh × Bính Đinh Nhật Chủ',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thiên Tướng', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'bazi_has_ten_god', tenGod: 'Chính Quan' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Ấn tinh Thiên Tướng tọa Mệnh đi cùng Chính Quan Bát Tự ("Quan Ấn tương tùy"): chữ tín, kỷ luật và tác phong công minh được cấp trên lẫn đối tác tin cậy.',
      actionableAdviceVi: 'Rất hợp đảm trách vị trí đại diện pháp luật, giám đốc vận hành hoặc quản trị nhân sự - pháp chế.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thiên Tướng Chưởng Ấn × Chính Quan',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hóa Giải] Cung Mệnh vướng Triệt Lộ gây thử thách thiếu thời nhưng Bát Tự Thân Vượng cung cấp nội lực dồi dào để bền chí vượt dốc, hậu vận bứt phá mạnh.',
      actionableAdviceVi: 'Kiên tâm rèn giũa thực lực trước tuổi ba mươi hai; mỗi trở ngại đầu đời đều đang tích lũy sức bật cho trung vận.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Triệt Đương Đầu × Bát Tự Thân Cường',
    },

    // ── C. Cơ Địa Y Lý & Điều Hậu Ngũ Hành (12 rules) ────────────────────
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Tật Ách', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Hãm'] },
            ],
          },
          { op: 'month_branch_in', branches: [11, 0, 1] },
        ],
      },
      claimVi: '[Giao Thoa Cơ Địa] Thái Dương hãm địa kết hợp Bát Tự sinh mùa Đông hàn ẩm chỉ báo cơ địa thiếu dương khí: dễ lạnh tay chân, mỏi thị lực và nhạy cảm tuần hoàn mùa lạnh.',
      actionableAdviceVi: 'Tắm nắng sớm 15 phút mỗi ngày, giữ ấm vùng gáy - bàn chân và duy trì tập luyện tăng nhịp tim vừa sức.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thái Dương Hàn Tượng × Đông Nguyệt Thiếu Hỏa',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Tật Ách' },
              { op: 'star_in_palace', star: 'Hỏa Tinh', palace: 'Tật Ách' },
              { op: 'star_in_palace', star: 'Linh Tinh', palace: 'Tật Ách' },
            ],
          },
          { op: 'month_branch_in', branches: [5, 6, 7] },
        ],
      },
      claimVi: '[Giao Thoa Cơ Địa] Hỏa tinh (Liêm Trinh/Hỏa/Linh) cư Tật Ách cộng hưởng Bát Tự sinh mùa Hạ viêm táo: cơ địa nhiệt vượng, dễ mất ngủ, khô nóng niêm mạc và tăng nhịp tim khi căng thẳng.',
      actionableAdviceVi: 'Ăn uống thanh nhiệt dưỡng âm, hạn chế cà phê muộn - đồ cay nóng và thực hành thở chậm hạ nhịp giao cảm buổi tối.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Hỏa Tinh Tật Ách × Hạ Nguyệt Viêm Táo',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Tật Ách', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Thiên Đồng', palace: 'Tật Ách', levels: ['Hãm'] },
            ],
          },
          { op: 'month_branch_in', branches: [11, 0, 1] },
        ],
      },
      claimVi: '[Giao Thoa Cơ Địa] Thủy tinh (Thái Âm/Thiên Đồng) hãm tại Tật Ách gặp lệnh tháng Đông thủy vượng: lưu tâm hệ thận - tiết niệu, nội tiết và cơ địa giữ nước nhiễm lạnh.',
      actionableAdviceVi: 'Uống nước ấm thay nước đá, hạn chế thức ăn mặn buổi tối và giữ ấm vùng thắt lưng Mệnh Môn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thủy Tinh Quá Hàn × Đông Lệnh',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Tật Ách' },
              { op: 'star_in_palace', star: 'Thất Sát', palace: 'Tật Ách' },
            ],
          },
          { op: 'month_branch_in', branches: [5, 6, 7] },
        ],
      },
      claimVi: '[Giao Thoa Cơ Địa] Kim tinh (Vũ Khúc/Thất Sát) tại Tật Ách gặp Bát Tự mùa Hạ hỏa khắc kim: đường hô hấp trên, xoang mũi họng và phế khí dễ nhạy cảm với không khí khô nóng.',
      actionableAdviceVi: 'Duy trì độ ẩm phòng điều hòa hợp lý, vệ sinh mũi họng bằng nước muối ấm và rèn luyện dung tích phổi.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Hỏa Khắc Phế Kim Giao Thoa Luận',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thiên Cơ', palace: 'Tật Ách', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Tật Ách', levels: ['Hãm'] },
            ],
          },
          { op: 'month_branch_in', branches: [8, 9, 10] },
        ],
      },
      claimVi: '[Giao Thoa Cơ Địa] Mộc tinh (Thiên Cơ/Tham Lang) hãm ở Tật Ách gặp mùa Thu kim vượng khắc mộc: lưu ý chức năng gan mật, gân cơ dây chằng và căng thẳng thần kinh.',
      actionableAdviceVi: 'Khởi động kỹ dây chằng trước khi chơi thể thao, ngủ trước 23 giờ (giờ Đởm - Can) và hạn chế rượu bia.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Kim Khắc Can Mộc Cơ Địa Luận',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Tử Vi', palace: 'Tật Ách' },
              { op: 'star_in_palace', star: 'Thiên Phủ', palace: 'Tật Ách' },
            ],
          },
          { op: 'month_branch_in', branches: [2, 3, 4] },
        ],
      },
      claimVi: '[Giao Thoa Cơ Địa] Thổ tinh (Tử Vi/Thiên Phủ) tại Tật Ách gặp mùa Xuân mộc vượng khắc thổ: hệ tiêu hóa dạ dày - tỳ vị dễ bị ảnh hưởng trực tiếp mỗi khi căng thẳng công việc.',
      actionableAdviceVi: 'Giữ kỷ luật ăn đúng bữa, tránh vừa họp vừa ăn và bổ sung thực phẩm ấm kiện tỳ.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Mộc Khắc Tỳ Thổ Điều Hậu Luận',
    },
    {
      stratum: 2,
      domain: 'phuc',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thiên Lương', palace: 'Phúc Đức', levels: ['Miếu', 'Vượng'] },
          { op: 'bazi_strength_is', value: 'CAN_BANG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Thọ tinh Thiên Lương miếu vượng ở Phúc Đức hòa quyện cùng Bát Tự Trung Hòa tạo nên nền tảng sức khỏe tâm - thân cân bằng và khả năng phục hồi tự nhiên rất tốt.',
      actionableAdviceVi: 'Duy trì nếp sống chừng mực, tĩnh tại để bảo toàn lợi thế trường thọ và sự minh mẫn lâu dài.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Ấm Tinh Phúc Đức × Trung Hòa Quý Khí',
    },
    {
      stratum: 2,
      domain: 'phuc',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Phúc Đức' },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Giao Thoa Chăm Sóc Tâm Thức] Phúc Đức có Hóa Kỵ đi cùng Bát Tự Thân Nhược cho thấy hệ thần kinh nhạy cảm, dễ tiêu hao năng lượng vì lo âu cho người khác.',
      actionableAdviceVi: 'Thiết lập ranh giới năng lượng tinh thần rõ ràng, ưu tiên giấc ngủ sâu và tiếp xúc thiên nhiên hàng tuần.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Phúc Đức Hóa Kỵ × Thân Nhược Dưỡng Thần',
    },
    {
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'palace_has_flag', palace: 'Tật Ách', flag: 'tuanTrung' },
              { op: 'palace_has_flag', palace: 'Tật Ách', flag: 'trietLo' },
            ],
          },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Hộ Thân] Bát Tự Thân Vượng nền tảng khí huyết khỏe kết hợp Tuần/Triệt chắn cung Tật Ách giúp sức đề kháng vững vàng, gặp bệnh dễ gặp đúng thầy thuốc giỏi.',
      actionableAdviceVi: 'Phát huy nền thể lực tốt bằng thể thao bền sức đều đặn, tránh chủ quan thức khuya tiêu xài sức khỏe.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Tuần Triệt Tật Ách × Thân Vượng Khí Cường',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thiên Đồng', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'day_stem_in', stems: [8, 9] },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Phúc tinh Thiên Đồng miếu vượng thủ Mệnh đồng hành cùng Nhật chủ Nhâm/Quý Thủy: tính tình uyển chuyển như nước, trí tuệ linh hoạt và giàu khả năng thích nghi.',
      actionableAdviceVi: 'Cần tự đặt cột mốc thời hạn cụ thể để dòng chảy linh hoạt hội tụ thành kết quả rõ nét.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thiên Đồng Phúc Thủy × Nhâm Quý Trí Thủy',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Vũ Khúc', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'day_stem_in', stems: [6, 7] },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Vũ Khúc Kim tinh miếu vượng tọa Mệnh trùng khớp Nhật chủ Canh/Tân Kim: ý chí kỷ luật sắc gọn, trọng cam kết và cực kỳ dứt khoát trong quản trị.',
      actionableAdviceVi: 'Bổ sung yếu tố Thủy (sự lắng nghe mềm mại) để phong cách lãnh đạo vừa uy nghiêm vừa thu phục nhân tâm.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Vũ Khúc Cương Kim × Canh Tân Nhật Chủ',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thiên Cơ', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'day_stem_in', stems: [0, 1] },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Thiên Cơ Mộc tinh miếu vượng tọa Mệnh tương thông Nhật chủ Giáp/Ất Mộc: sức học hỏi vươn lên bền bỉ, giàu lòng nhân ái và sáng tạo cấu trúc không ngừng.',
      actionableAdviceVi: 'Chọn lĩnh vực giáo dục, kiến trúc phần mềm hoặc phát triển bền vững để phát huy trọn vẹn bản chất nhân mộc.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thiên Cơ Nhân Mộc × Giáp Ất Sinh Cơ',
    },

    // ── D. Phu Thê, Gia Đạo & Dịch Chuyển Thiên Di (12 rules) ─────────────
    {
      stratum: 2,
      domain: 'phu_the',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Phu Thê', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Phu Thê', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Thiên Phủ', palace: 'Phu Thê', levels: ['Miếu', 'Vượng'] },
            ],
          },
          { op: 'bazi_strength_is', value: 'CAN_BANG' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Cung Phu Thê đắc cát tinh miếu vượng song hành cùng Bát Tự Trung Hòa tạo nên đời sống hôn nhân cân xứng, đôi bên biết tôn trọng và nâng đỡ nhau.',
      actionableAdviceVi: 'Gìn giữ thói quen đồng thuận tài chính và chia sẻ mục tiêu gia đình theo từng chặng năm năm.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Phu Thê Đắc Vị × Bát Tự Hòa Bình',
    },
    {
      stratum: 2,
      domain: 'phu_the',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Thất Sát', palace: 'Phu Thê' },
              { op: 'star_in_palace', star: 'Phá Quân', palace: 'Phu Thê' },
              { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Phu Thê' },
            ],
          },
          { op: 'bazi_has_ten_god', tenGod: 'Thương Quan' },
        ],
      },
      claimVi: '[Giao Thoa Hôn Nhân] Phu Thê mang sao cá tính mạnh đi cùng Thương Quan trong Bát Tự: cả hai đều sắc sảo và trọng tự do cá nhân, dễ va chạm lời nói nếu gò ép khuôn mẫu cũ.',
      actionableAdviceVi: 'Xây dựng mô hình bạn đời tri kỷ tôn trọng sự nghiệp độc lập của nhau và giao tiếp bằng sự ghi nhận tích cực.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Cương Tinh Phu Thê × Thương Quan Cá Tính',
    },
    {
      stratum: 2,
      domain: 'phu_the',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Phu Thê' },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Giao Thoa Tinh Cảm] Hóa Kỵ tại Phu Thê gặp Bát Tự Thân Nhược phản ánh tâm lý nặng tình, dễ đặt quá nhiều kỳ vọng an toàn cảm xúc lên vai người bạn đời.',
      actionableAdviceVi: 'Vun đắp sự tự chủ tài chính và đời sống tinh thần cá nhân vững vàng để tình yêu trở nên nhẹ nhàng, tự do hơn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Phu Thê Hóa Kỵ × Thân Nhược Trọng Tình',
    },
    {
      stratum: 2,
      domain: 'thien_di',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Thiên Mã', palace: 'Thiên Di' },
              { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Thiên Di', levels: ['Miếu', 'Vượng'] },
            ],
          },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Song Kiếm Mở Cõi] Thiên Di rực sáng Thiên Mã/Thái Dương kết hợp Bát Tự Thân Vượng khẳng định bản lĩnh vươn ra biển lớn, càng đi xa lập nghiệp càng mở mang vị thế.',
      actionableAdviceVi: 'Ưu tiên làm việc tại các đô thị trung tâm lớn hoặc thị trường quốc tế để không gian phát triển xứng tầm nội lực.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thiên Di Động Khí × Bát Tự Cường Vượng',
    },
    {
      stratum: 2,
      domain: 'thien_di',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Thiên Di' },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Giao Thoa Định Vị] Thiên Di vướng Hóa Kỵ lại gặp Bát Tự Thân Nhược cho thấy xa nhà đơn độc dễ hao sức; lập nghiệp dựa trên căn cứ địa quen thuộc hoặc làm việc từ xa sẽ thuận lợi hơn.',
      actionableAdviceVi: 'Phát triển chiều sâu tại địa bàn có sẵn mạng lưới hậu thuẫn gia đình - đồng môn trước khi mở chi nhánh xa.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thiên Di Hóa Kỵ × Thân Nhược Thủ Căn',
    },
    {
      stratum: 2,
      domain: 'thien_di',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thiên Cơ', palace: 'Thiên Di', levels: ['Miếu', 'Vượng', 'Đắc'] },
          { op: 'bazi_has_ten_god', tenGod: 'Thực Thần' },
        ],
      },
      claimVi: '[Song Kiếm Hợp Bích] Thiên Cơ sáng ở Thiên Di gặp Thực Thần Bát Tự giúp đi xa giao lưu học thuật, công nghệ và văn hóa cực kỳ duyên dáng, đi tới đâu cũng có tri âm.',
      actionableAdviceVi: 'Tích cực tham gia các cộng đồng chuyên gia quốc tế và chia sẻ giải pháp mở để thu hút cơ hội toàn cầu.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thiên Cơ Ngoại Giao × Thực Thần Hòa Khí',
    },
    {
      stratum: 3,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'derived_node', nodeId: 'VM-CC-035' },
          {
            op: 'or',
            args: [
              { op: 'bazi_strength_is', value: 'THAN_VUONG' },
              { op: 'bazi_strength_is', value: 'CAN_BANG' },
            ],
          },
        ],
      },
      claimVi: '[Đỉnh Cao Thương Mại] Lộc Mã Giao Trì của Tử Vi hội tụ cùng Bát Tự vượng/cân bằng mở ra vận hội thương mại lưu thông lớn và khả năng xoay vòng vốn hiệu quả cao.',
      actionableAdviceVi: 'Tối ưu chuỗi cung ứng và tốc độ quay vòng vốn lưu động, đồng thời giữ tỷ lệ dự trữ ngoại tệ/thanh khoản chuẩn.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Lộc Mã Giao Trì × Nội Lực Bát Tự',
    },
    {
      stratum: 3,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'derived_node', nodeId: 'VM-CC-038' },
          { op: 'bazi_strength_is', value: 'THAN_VUONG' },
        ],
      },
      claimVi: '[Đỉnh Cao Quý Cách] Tam Kỳ Gia Hội (Khoa - Quyền - Lộc) trên bàn Tử Vi đồng hành cùng Bát Tự Thân Vượng tạo thế hội tụ hiếm có giữa tài năng, vị thế và sức bền.',
      actionableAdviceVi: 'Hướng thành tựu cá nhân vào việc kiến tạo di sản tri thức và nâng đỡ thế hệ kế cận.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Tam Kỳ Gia Hội × Thân Vượng Đại Thành',
    },
    {
      stratum: 2,
      domain: 'phuc',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Phúc Đức', levels: ['Miếu', 'Vượng'] },
          { op: 'bazi_has_ten_god', tenGod: 'Chính Ấn' },
        ],
      },
      claimVi: '[Song Kiếm Phúc Ấm] Thái Âm miếu vượng cư Phúc Đức song hành Chính Ấn trong Bát Tự biểu thị chiều sâu tĩnh tại của tâm hồn và phúc ấm nhân hậu từ mẫu thân/gia tộc.',
      actionableAdviceVi: 'Gìn giữ nếp sống hiếu đễ, nghiên cứu văn hóa và dành không gian yên tĩnh tái tạo năng lượng sáng tạo.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Thái Âm Phúc Đức × Từ Mẫu Chính Ấn',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Văn Xương', palace: 'Quan Lộc' },
          { op: 'bazi_has_ten_god', tenGod: 'Thực Thần' },
        ],
      },
      claimVi: '[Song Kiếm Văn Chương] Văn Xương hội Quan Lộc gặp Thực Thần Bát Tự tạo ngòi bút sắc sảo, khả năng sư phạm truyền đạt mạch lạc và tư duy thiết kế sản phẩm tinh tế.',
      actionableAdviceVi: 'Viết sách, xây dựng tài liệu chuẩn ngành hoặc phát triển sản phẩm giáo dục - công nghệ phục vụ số đông.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Văn Xương Khoa Giáp × Thực Thần Tú Khí',
    },
    {
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Tả Phụ', palace: 'Mệnh' },
          { op: 'bazi_has_ten_god', tenGod: 'Tỷ Kiên' },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: '[Song Kiếm Trợ Lực] Bát Tự Thân Nhược cần đồng đội lại được Tả Phụ hội Mệnh và Tỷ Kiên trợ thân: sức mạnh lớn nhất nằm ở khả năng liên kết những người cộng sự trung thành.',
      actionableAdviceVi: 'Luôn xây dựng đội nhóm nồng cốt đi đường dài và chia sẻ thành quả công bằng minh bạch.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Tả Phụ Trợ Tinh × Tỷ Kiên Bang Thân',
    },
    {
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Liêm Trinh', palace: 'Quan Lộc', levels: ['Miếu', 'Vượng'] },
          { op: 'month_branch_in', branches: [11, 0, 1] },
        ],
      },
      claimVi: '[Song Kiếm Điều Hậu] Bát Tự sinh mùa Đông hàn lạnh gặp Liêm Trinh Âm Hỏa miếu vượng tại Quan Lộc: ngọn lửa nhiệt huyết kỷ cương trong công việc chính là nguồn sưởi ấm vận mệnh.',
      actionableAdviceVi: 'Giữ nhịp làm việc có mục tiêu rõ ràng mỗi ngày để duy trì ngọn lửa động lực nội sinh.',
      classicalSource: 'Tổng Hợp Nghiệm Lý Vận Mệnh · Liêm Trinh Tinh Hỏa × Đông Hàn Giải Đống',
    },
  ];

  return raw.map((r, i) => ({
    id: `VM-CR-${String(i + 1).padStart(3, '0')}`,
    silo: 'cross',
    ...r,
  }));
}
