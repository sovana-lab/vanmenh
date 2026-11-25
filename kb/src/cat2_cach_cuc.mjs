/**
 * Category 2: Cách Cục Kinh Điển Nam Phái & Toàn Thư + Empirical Forks Can Canh/Nhâm (64 Rules)
 * 100% Clean-Room Scholarly Synthesis from Public-Domain Classics:
 * - Tử Vi Đẩu Số Toàn Thư (Thái Vi Phú, Cốt Tủy Phú, Hình Tính Phú)
 * - Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang)
 * - Tử Vi Nghiệm Lý (Cụ Thiên Lương)
 */

export function buildCat2CachCucRules() {
  const raw = [
    // ── 1. Tử Phủ Vũ Tướng & Quân Thần Khánh Hội (10 rules) ──────────────
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Tử Vi', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Phủ', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Vũ Khúc', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Tướng', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Cách cục Tử Phủ Vũ Tướng hội chiếu Mệnh viên tạo nên khung quản trị toàn diện: vừa có tầm nhìn điều hành, vừa có kỷ luật tài chính và chữ tín thực thi.',
      actionableAdviceVi: 'Phù hợp xây dựng sự nghiệp trong các tổ chức quy mô lớn, định chế tài chính hoặc thiết lập hệ thống quản trị doanh nghiệp bài bản.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Tử Phủ Vũ Tướng Cách)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thiên Phủ', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Tử Phủ đồng cung tại Mệnh (Dần hoặc Thân) dung hợp quyền uy lãnh đạo và năng lực bảo toàn kho tàng, làm việc thận trọng nhưng có tầm vóc.',
      actionableAdviceVi: 'Cần chủ động bước ra khỏi vùng an toàn đúng thời điểm để tránh sự do dự giữa tiến công mở rộng và giữ vững hiện trạng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Đẩu Số Cốt Tủy Phú (Tử Phủ Đồng Cung)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Tử Vi', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Tả Phụ', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Hữu Bật', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Quân Thần Khánh Hội (Tử Vi hội đủ Tả Phụ, Hữu Bật) biểu trưng năng lực quy tụ nhân tài đồng lòng phò tá, làm lớn nhờ sức mạnh tập thể.',
      actionableAdviceVi: 'Xây dựng cơ chế đãi ngộ công bằng và trao quyền thực chất cho đội ngũ cốt cán để nhân bội thành tựu.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Quân Thần Khánh Hội)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Tử Vi', palace: 'Quan Lộc' },
          { op: 'star_in_tam_phuong', star: 'Văn Xương', palace: 'Quan Lộc' },
          { op: 'star_in_tam_phuong', star: 'Văn Khúc', palace: 'Quan Lộc' },
        ],
      },
      claimVi: 'Tử Vi tại tam phương Quan Lộc hội Văn Xương, Văn Khúc kết hợp bản lĩnh điều hành với nền tảng học thức, lập luận sắc sảo và văn phong chuẩn mực.',
      actionableAdviceVi: 'Rất thuận lợi cho vị trí hoạch định chiến lược, điều hành viện nghiên cứu, biên tập chính sách hoặc lãnh đạo khối tri thức.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Cách Cục Quý Hiển',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Tử Vi', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Khôi', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Việt', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Đế tinh hội Khôi Việt chủ về quý nhân thượng cấp nâng đỡ đúng bước ngoặt lớn, dễ đạt vị trí dẫn đầu trong các kỳ tuyển chọn chuẩn mực.',
      actionableAdviceVi: 'Giữ trọn đạo lý tri ân người dẫn dắt và chủ động chuẩn bị năng lực sẵn sàng trước khi cơ hội đề bạt xuất hiện.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Tọa Quý Hướng Quý)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
          { op: 'not', arg: { op: 'star_in_tam_phuong', star: 'Tả Phụ', palace: 'Mệnh' } },
          { op: 'not', arg: { op: 'star_in_tam_phuong', star: 'Hữu Bật', palace: 'Mệnh' } },
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Địa Không', palace: 'Mệnh' },
              { op: 'star_in_tam_phuong', star: 'Địa Kiếp', palace: 'Mệnh' },
            ],
          },
        ],
      },
      claimVi: 'Tử Vi vô Tả Hữu lại hội Không Kiếp ("Đế ngộ hung đồ / Cô quân") phản ánh tư tưởng khác biệt, muốn làm lớn nhưng thiếu bộ máy thực thi đồng điệu.',
      actionableAdviceVi: 'Đi theo con đường chuyên gia độc lập hoặc nghiên cứu triết học - công nghệ chuyên sâu thay vì mở bộ máy nhân sự cồng kềnh.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Tử Vi Vô Phụ Bật)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Tài Bạch' },
          { op: 'star_in_palace', star: 'Thiên Phủ', palace: 'Tài Bạch' },
        ],
      },
      claimVi: 'Vũ Phủ đồng lâm tại Tài Bạch kết hợp năng lực kiếm tiền sắc bén của Vũ Khúc với kho tích sản kiên cố của Thiên Phủ, tạo nền tài chính dày dặn.',
      actionableAdviceVi: 'Phát huy mô hình quản lý tài sản gia đình (family office) hoặc đầu tư tích sản thực tạo dòng tiền kép.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Phú Cách Luận',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Tử Vi', palace: 'Quan Lộc' },
          { op: 'star_in_palace', star: 'Thiên Tướng', palace: 'Quan Lộc' },
        ],
      },
      claimVi: 'Tử Tướng đồng cung tại Quan Lộc (Thìn/Tuất) tạo thế vừa nắm quyền điều phối vừa giữ ấn tín thực thi, có duyên cải cách hệ thống tổ chức.',
      actionableAdviceVi: 'Kết hợp quyết sách táo bạo với cơ chế kiểm soát rủi ro chặt chẽ để vượt qua sức cản của cấu trúc cũ.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Thìn Tuất Tử Tướng',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tai',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thiên Phủ', palace: 'Tài Bạch' },
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Địa Không', palace: 'Tài Bạch' },
              { op: 'star_in_tam_phuong', star: 'Địa Kiếp', palace: 'Tài Bạch' },
            ],
          },
        ],
      },
      claimVi: 'Thiên Phủ tại Tài Bạch hội Địa Không, Địa Kiếp ("Kho lộ phùng Không") cảnh báo nguy cơ thủng quỹ dự trữ do dự án mạo hiểm ngoài kế hoạch.',
      actionableAdviceVi: 'Tách biệt hoàn toàn tài khoản lưu ký dài hạn khỏi tài khoản vận hành kinh doanh hàng ngày.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp (Thiên Phủ Phùng Không)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thiên Tướng', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Vũ Tướng đồng cung tại Dần/Thân dung hòa tính quyết đoán tài chính của Vũ Khúc với phong thái công tâm điềm đạm của Thiên Tướng.',
      actionableAdviceVi: 'Thích hợp vai trò giám đốc tài chính, quản trị điều hành hoặc chuyên gia thẩm định độc lập.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Vũ Tướng Dần Thân',
    },

    // ── 2. Cơ Nguyệt Đồng Lương (6 rules) ────────────────────────────────
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thiên Cơ', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Lương', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Cách cục Cơ Nguyệt Đồng Lương hội đủ ở tam phương Mệnh chủ về trí thức chuyên môn, quy trình chuẩn mực, hợp vai trò tham mưu, giáo dục, y tế và quản trị định chế.',
      actionableAdviceVi: 'Phát triển sự nghiệp dựa trên uy tín chuyên gia dài hạn và hệ thống quy chuẩn vững chắc thay vì đầu cơ mạo hiểm.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Cơ Nguyệt Đồng Lương Tác Lại Nhân)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thiên Cơ', palace: 'Quan Lộc' },
          { op: 'star_in_tam_phuong', star: 'Thiên Lương', palace: 'Quan Lộc' },
          {
            op: 'or',
            args: [
              { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Quan Lộc' },
              { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Quan Lộc' },
            ],
          },
        ],
      },
      claimVi: 'Cơ Lương hội Khoa/Quyền tại Quan Lộc ("Thiện ấm triều cương") biểu trưng tầm cao về học thuật, hoạch định chiến lược hoặc cố vấn kỹ trị.',
      actionableAdviceVi: 'Công bố công trình nghiên cứu, sách chuyên khảo hoặc phương pháp luận để khẳng định vị thế đầu ngành.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Cơ Lương Gia Hội)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thiên Đồng', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thái Âm', palace: 'Mệnh' },
          { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
        ],
      },
      claimVi: 'Đồng Âm đồng cung miếu vượng (tại Tý — "Thủy trừng quế ngạc") đem lại tâm hồn trong sáng, thẩm mỹ tinh tế và phúc lộc thanh nhàn.',
      actionableAdviceVi: 'Rèn thêm kỷ luật mục tiêu cụ thể để tài năng nghệ thuật và nghiên cứu không dừng ở mức thưởng ngoạn.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Thủy Trừng Quế Ngạc)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thiên Đồng', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thiên Lương', palace: 'Mệnh' },
          { op: 'star_brightness_in', star: 'Thiên Lương', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
        ],
      },
      claimVi: 'Đồng Lương đồng cung đắc địa (Dần/Thân) hội tụ phúc tinh và ấm tinh, cuộc đời nhiều lần được hóa giải trắc trở nhờ đức độ và chuyên môn chân chính.',
      actionableAdviceVi: 'Phù hợp tuyệt vời với nghề y dược, giáo dục, kiểm định an toàn hoặc quản trị phúc lợi cộng đồng.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Đồng Lương Dần Thân',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thiên Cơ', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thái Âm', palace: 'Mệnh' },
          { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Mệnh', levels: ['Hãm'] },
        ],
      },
      claimVi: 'Cơ Âm đồng cung gặp Thái Âm hãm địa khiến nội tâm cực kỳ nhạy cảm, giàu trực giác nhưng dễ dao động khi môi trường thiếu điểm tựa ổn định.',
      actionableAdviceVi: 'Xây dựng quy trình làm việc chuẩn hóa và chọn cộng sự có tính thực thi trầm ổn để neo giữ cảm xúc.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Cơ Âm Dần Thân',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'phuc',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Phúc Đức' },
          { op: 'star_in_tam_phuong', star: 'Thiên Lương', palace: 'Phúc Đức' },
          { op: 'not', arg: { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Phúc Đức' } },
        ],
      },
      claimVi: 'Phúc Đức hội Đồng Lương thanh sạch không vướng Hóa Kỵ cho thấy nền tảng tâm thức an hòa, biết buông xả đúng lúc và giàu thọ khí.',
      actionableAdviceVi: 'Duy trì thói quen tri ân nguồn cội và lối sống dưỡng sinh tự nhiên để bảo toàn nguồn năng lượng an lành.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Luận Cung Phúc Đức',
    },

    // ── 3. Sát Phá Liêm Tham & Hỏa Linh Tham (8 rules) ───────────────────
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thất Sát', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Phá Quân', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Tham Lang', palace: 'Mệnh' },
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Thất Sát', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Phá Quân', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
            ],
          },
        ],
      },
      claimVi: 'Cách cục Sát Phá Tham miếu vượng tại Mệnh là mẫu người hành động quyết liệt, sinh ra để tiên phong mở đường trong bối cảnh biến động lớn.',
      actionableAdviceVi: 'Đặt mình vào những bài toán tăng trưởng đột phá, nhưng bắt buộc xây dựng van kiểm soát rủi ro ở giai đoạn gặt hái.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Sát Phá Tham Nhập Miếu)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thất Sát', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Phá Quân', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Tham Lang', palace: 'Mệnh' },
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Phá Quân', palace: 'Mệnh', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Mệnh', levels: ['Hãm'] },
            ],
          },
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Kình Dương', palace: 'Mệnh' },
              { op: 'star_in_tam_phuong', star: 'Địa Kiếp', palace: 'Mệnh' },
            ],
          },
        ],
      },
      claimVi: 'Sát Phá Tham hãm địa hội thêm Kình Dương hoặc Địa Kiếp báo hiệu hành trình lập nghiệp nhiều va đập, dễ hao sức vì xung lực mạo hiểm quá đà.',
      actionableAdviceVi: 'Chuyển hóa xung lực mạnh vào rèn luyện một nghề kỹ thuật chuyên sâu (cơ khí, ngoại khoa, công nghệ) để "lấy nghệ chế sát".',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Trúc La Tam Hạn',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Tài Bạch', levels: ['Miếu', 'Vượng'] },
          { op: 'star_in_tam_phuong', star: 'Hỏa Tinh', palace: 'Tài Bạch' },
        ],
      },
      claimVi: 'Hỏa Tham đồng lâm hoặc hội chiếu cung Tài Bạch miếu vượng chủ về bước ngoặt tài chính bùng nổ nhanh khi hội tụ đúng thiên thời thị trường.',
      actionableAdviceVi: 'Chốt lời có kỷ luật và chuyển hóa ngay phần thắng đột biến sang tài sản thực bền vững để tránh chu kỳ thoái trào.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Tham Hỏa Tương Phùng)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          { op: 'star_in_tam_phuong', star: 'Linh Tinh', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Linh Tham cách tại Mệnh miếu vượng tạo khả năng phản ứng chiến thuật sắc bén, bền bỉ nắm bắt cơ hội ngách mà số đông chưa kịp nhìn thấy.',
      actionableAdviceVi: 'Phát huy lợi thế đi nhanh ở thị trường ngách công nghệ hoặc thương mại, đồng thời chuẩn hóa quy trình giữ khách hàng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Tham Linh Tịnh Thủ)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Quan Lộc' },
          { op: 'star_in_palace', star: 'Thiên Tướng', palace: 'Quan Lộc' },
        ],
      },
      claimVi: 'Liêm Tướng đồng cung tại Quan Lộc kết hợp kỷ cương pháp chế của Liêm Trinh với ấn tín công minh của Thiên Tướng, giữ vững chuẩn mực tổ chức.',
      actionableAdviceVi: 'Định hướng phát triển trong quản trị tuân thủ, pháp chế doanh nghiệp, kiểm toán hoặc điều hành công vụ.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Liêm Tướng Tý Ngọ',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Quan Lộc' },
          { op: 'star_in_palace', star: 'Thất Sát', palace: 'Quan Lộc' },
        ],
      },
      claimVi: 'Vũ Sát đồng cung ở Quan Lộc mang khí chất thép của người thực chiến, dám nhận nhiệm vụ khó ở tuyến đầu kỹ thuật hoặc thương trường.',
      actionableAdviceVi: 'Chú ý an toàn lao động và xây dựng đội ngũ hậu phương mềm mỏng để giảm ma sát nhân sự.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Vũ Sát Mão Dậu',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thất Sát', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Tử Sát đồng cung tại Tỵ/Hợi ("Hóa Sát vi Quyền") biến xung lực quyết liệt của Thất Sát thành bản lĩnh cầm quyền độc lập đầy uy tín.',
      actionableAdviceVi: 'Thích hợp tự chủ điều hành đơn vị độc lập hoặc dẫn dắt cuộc chuyển đổi lớn của doanh nghiệp.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Tử Vi Thất Sát Hóa Quyền)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'phu_the',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Phu Thê' },
          { op: 'star_in_palace', star: 'Tham Lang', palace: 'Phu Thê' },
        ],
      },
      claimVi: 'Liêm Tham đồng cung hãm địa tại Phu Thê (Tỵ/Hợi) cho thấy đời sống tình cảm giàu sức hút nhưng dễ gặp sóng gió do cảm xúc mãnh liệt và ngoại cảnh tác động.',
      actionableAdviceVi: 'Nên lập gia đình muộn, giữ sự minh bạch tài chính - giao tế và cùng hướng năng lượng vào mục tiêu sự nghiệp chung.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Liêm Tham Tỵ Hợi',
    },

    // ── 4. Nhật Nguyệt & Cự Nhật Cách Cục (10 rules) ─────────────────────
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thái Dương', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
          {
            op: 'not',
            arg: { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Hãm'] },
          },
          {
            op: 'not',
            arg: { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Mệnh', levels: ['Hãm'] },
          },
        ],
      },
      claimVi: 'Nhật Nguyệt Tịnh Minh hội chiếu Mệnh viên cân bằng hoàn hảo giữa tầm nhìn đối ngoại quang minh (Nhật) và chiều sâu tích lũy nội tâm (Nguyệt).',
      actionableAdviceVi: 'Tận dụng lợi thế song hành danh tiếng và thực lực tài chính để phát triển sự nghiệp bền vững nhiều thập kỷ.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Nhật Nguyệt Tịnh Minh)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Hãm'] },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Nhật Nguyệt kém sáng hội Mệnh ("Nhật Nguyệt phản bối") cho thấy đương số phải tự thân lập nghiệp xa quê, làm việc trái giờ hoặc nỗ lực gấp đôi buổi đầu.',
      actionableAdviceVi: 'Hợp làm việc với thị trường quốc tế khác múi giờ, công nghệ hậu trường hoặc lập nghiệp phương xa để hóa giải nghịch thế.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Nhật Nguyệt Phản Bối)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thái Dương', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thiên Lương', palace: 'Mệnh' },
          { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
        ],
      },
      claimVi: 'Nhật Chiếu Lôi Môn (Thái Dương Thiên Lương đồng cung miếu vượng tại Mão) tỏa rạng danh tiếng học thuật, chính trực và tinh thần khai sáng cộng đồng.',
      actionableAdviceVi: 'Đi theo con đường nghiên cứu, giáo dục, truyền thông tri thức hoặc quản trị công minh để danh thực tương xứng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Nhật Chiếu Lôi Môn)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Thái Âm', palace: 'Mệnh', levels: ['Miếu'] },
          { op: 'not', arg: { op: 'star_in_palace', star: 'Thiên Đồng', palace: 'Mệnh' } },
          { op: 'star_in_tam_phuong', star: 'Thái Dương', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Nguyệt Lãng Thiên Môn (Thái Âm miếu độc tọa hội Thái Dương sáng) kết tinh trí tuệ tĩnh lặng, phú quý thanh cao và tầm nhìn đầu tư sâu sắc.',
      actionableAdviceVi: 'Giữ phong thái điềm tĩnh tích lũy tài sản tri thức và điền sản qua các chu kỳ dài hạn.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Nguyệt Lãng Thiên Môn)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'vo_chinh_dieu', palace: 'Mệnh', value: true },
          { op: 'star_in_tam_phuong', star: 'Thái Dương', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Lương', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Minh Châu Xuất Hải (Mệnh vô chính diệu được Nhật Nguyệt sáng sủa tam hợp hội chiếu) biểu trưng khả năng hấp thu tinh hoa môi trường và tỏa sáng bền vững về hậu vận.',
      actionableAdviceVi: 'Chọn môi trường học thuật hoặc tổ chức hàng đầu làm bệ phóng để mượn lực ngoại cảnh kích hoạt tài năng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Minh Châu Xuất Hải)',
      hanziOriginal: '三合明珠生旺地，穩步蟾宮。',
      hanViet: 'Tam hợp minh châu sinh vượng địa, ổn bộ Thiềm cung.',
      literalMeaningVi: 'Mệnh Vô Chính Diệu được Thái Dương, Thái Âm và Thiên Lương hội chiếu trong Tam Phương Tứ Chính.',
      rarityPct: 4.014,
      frequencyBps: 401,
      classicalStatus: 'verified',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Cự Môn', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Thái Dương', palace: 'Mệnh' },
          { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
        ],
      },
      claimVi: 'Cự Nhật Đồng Lâm tại Dần (Thái Dương vượng chiếu sáng ám tinh Cự Môn) biến năng lực phản biện sắc bén thành uy tín ngoại giao và truyền thông quốc tế.',
      actionableAdviceVi: 'Học giỏi ngoại ngữ, luật pháp hoặc truyền thông xuyên biên giới để phát huy trọn vẹn cách cục "thực lộc trì danh".',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Cự Nhật Đồng Cung)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Cự Môn', palace: 'Quan Lộc' },
          { op: 'star_in_palace', star: 'Thiên Cơ', palace: 'Quan Lộc' },
        ],
      },
      claimVi: 'Cự Cơ đồng cung tại Quan Lộc (Mão/Dậu) kết hợp tư duy hệ thống của Thiên Cơ với lập luận sắc bén của Cự Môn, rất mạnh về nghiên cứu chính sách và phân tích dữ liệu.',
      actionableAdviceVi: 'Kiên định theo đuổi một chuyên ngành sâu thay vì nhảy việc khi gặp tranh luận chuyên môn.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Cự Cơ Mão Dậu',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_brightness_in', star: 'Cự Môn', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Hóa Khoa', palace: 'Mệnh' },
              { op: 'star_in_tam_phuong', star: 'Hóa Quyền', palace: 'Mệnh' },
              { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Mệnh' },
            ],
          },
        ],
      },
      claimVi: 'Thạch Trung Ẩn Ngọc (Cự Môn vượng hội Khoa/Quyền/Lộc) ví như ngọc quý ẩn trong đá: càng qua mài giũa thực tế càng bộc lộ tài năng xuất chúng.',
      actionableAdviceVi: 'Đừng nóng vội phô trương sớm; hãy để chất lượng công trình và chiều sâu chuyên môn tự lên tiếng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Thạch Trung Ẩn Ngọc)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Cự Môn', palace: 'Mệnh' },
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Cự Môn gặp Hóa Kỵ đồng cung tại Mệnh làm tăng nguy cơ hiểu lầm ngôn từ, thị phi truyền thông hoặc tự dày vò nội tâm vì chi tiết khắt khe.',
      actionableAdviceVi: 'Chọn nghề nghiệp dùng sự sắc sảo để kiểm lỗi (kiểm toán, QA phần mềm, pháp y, hiệu đính) giúp chuyển hung thành dụng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp (Cự Môn Hóa Kỵ)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'phu_the',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thái Dương', palace: 'Phu Thê' },
          { op: 'star_in_palace', star: 'Thái Âm', palace: 'Phu Thê' },
        ],
      },
      claimVi: 'Nhật Nguyệt đồng lâm tại Phu Thê (Sửu/Mùi) biểu thị người bạn đời có hai mặt tính cách vừa hướng ngoại nhiệt tình vừa hướng nội trầm tư theo từng giai đoạn.',
      actionableAdviceVi: 'Thấu hiểu chu kỳ năng lượng của người bạn đời thay vì đòi hỏi họ lúc nào cũng giữ một trạng thái cảm xúc cố định.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Nhật Nguyệt Sửu Mùi',
    },

    // ── 5. Lộc Mã Giao Trì, Song Lộc & Tam Kỳ Gia Hội (10 rules) ─────────
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thiên Mã', palace: 'Tài Bạch' },
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Lộc Tồn', palace: 'Tài Bạch' },
              { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Tài Bạch' },
            ],
          },
        ],
      },
      claimVi: 'Lộc Mã Giao Trì hội cung Tài Bạch là thượng cách thương mại động: dòng vốn càng lưu thông qua thương mại, xuất nhập khẩu hoặc di chuyển càng sinh sôi.',
      actionableAdviceVi: 'Mở rộng kênh phân phối liên vùng hoặc quốc tế thay vì giam vốn tĩnh tại một địa bàn hẹp.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Lộc Mã Giao Trì)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'thien_di',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thiên Mã', palace: 'Thiên Di' },
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Lộc Tồn', palace: 'Thiên Di' },
              { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Thiên Di' },
            ],
          },
        ],
      },
      claimVi: 'Thiên Mã tọa Thiên Di gặp Lộc tinh chiếu mệnh khẳng định cơ hội phát đạt lớn nằm ở phương xa, công tác quốc tế hoặc dịch chuyển nơi lập nghiệp.',
      actionableAdviceVi: 'Chủ động đón nhận các cơ hội luân chuyển vùng miền và xây dựng năng lực làm việc đa văn hóa.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Luận Thiên Mã Ngộ Lộc',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Lộc Tồn', palace: 'Tài Bạch' },
          { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Tài Bạch' },
          { op: 'not', arg: { op: 'palace_has_flag', palace: 'Tài Bạch', flag: 'trietLo' } },
        ],
      },
      claimVi: 'Song Lộc Triều Viên (Lộc Tồn và Hóa Lộc cùng hội Tài Bạch không bị Triệt phá) tạo nguồn lực tài chính dồi dào từ cả tích lũy kỷ luật lẫn cơ hội thị trường.',
      actionableAdviceVi: 'Kết hợp quản trị gia sản bền vững với hoạt động đầu tư mở rộng chuỗi giá trị kinh doanh.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Song Lộc Triều Viên)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Hóa Quyền', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Hóa Khoa', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Tam Kỳ Gia Hội (Hóa Khoa, Hóa Quyền, Hóa Lộc cùng hội Mệnh - Quan - Tài) hội tụ trọn vẹn ba trụ cột: uy tín chuyên môn, quyền lực thực thi và nguồn lực tài chính.',
      actionableAdviceVi: 'Đặt mục tiêu cống hiến tầm vóc dài hạn và giữ sự khiêm cung để thành tựu không bị đứt gãy trên đỉnh cao.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Khoa Quyền Lộc Hợp)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tai',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch' },
              { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Tài Bạch' },
            ],
          },
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Địa Không', palace: 'Tài Bạch' },
              { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Tài Bạch' },
              { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Tài Bạch' },
            ],
          },
        ],
      },
      claimVi: 'Lộc Phùng Xung Phá tại Tài Bạch (Lộc đi liền Không Kiếp hoặc Hóa Kỵ) cảnh báo dòng tiền vào nhanh nhưng dễ thất thoát bất ngờ vì lỗ hổng quản trị.',
      actionableAdviceVi: 'Khóa lợi nhuận ngay sau mỗi thương vụ thành công vào tài sản hữu hình ít biến động, tránh tái tất tay liên hoàn.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Lộc Phùng Xung Phá)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'thien_di',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Thiên Mã', palace: 'Thiên Di' },
          {
            op: 'or',
            args: [
              { op: 'palace_has_flag', palace: 'Thiên Di', flag: 'trietLo' },
              { op: 'star_in_palace', star: 'Đà La', palace: 'Thiên Di' },
            ],
          },
        ],
      },
      claimVi: 'Thiên Mã tại Thiên Di gặp Triệt Lộ hoặc Đà La ("Chiết túc mã / Mã vướng rào") báo hiệu việc đi xa, xuất ngoại hay đổi địa bàn dễ gặp trì hoãn thủ tục ban đầu.',
      actionableAdviceVi: 'Chuẩn bị hồ sơ thị thực, phương tiện và kế hoạch dự phòng sớm gấp đôi thời gian thông lệ trước mỗi chuyến đi lớn.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Thiên Mã Ngộ Triệt Đà',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Văn Xương', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Văn Khúc', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Hóa Khoa', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Xương Khúc hội Hóa Khoa tại tam phương Mệnh kết tinh tư chất học thuật sáng láng, thi cử đỗ đạt và khả năng diễn đạt tri thức chuẩn mực.',
      actionableAdviceVi: 'Đầu tư sâu vào nghiên cứu học thuật, bằng cấp quốc tế hoặc xuất bản tri thức chuyên ngành.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Văn Tinh Ám Củng)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'quan',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Văn Xương', palace: 'Quan Lộc' },
              { op: 'star_in_palace', star: 'Văn Khúc', palace: 'Quan Lộc' },
            ],
          },
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Quan Lộc' },
        ],
      },
      claimVi: 'Văn tinh Xương/Khúc gặp Hóa Kỵ tại Quan Lộc nhắc nhở rủi ro sai sót câu chữ hợp đồng, nhầm lẫn chứng từ hoặc chậm trễ thủ tục hành chính.',
      actionableAdviceVi: 'Áp dụng quy trình đối soát chéo (four-eyes check) cho mọi hợp đồng, báo cáo tài chính và hồ sơ pháp lý trước khi phát hành.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Văn Tinh Ngộ Kỵ',
    },

    // ── 6. Tuần/Triệt Đương Đầu & Không Kiếp Đắc Địa (8 rules) ──────────
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' },
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Tử Vi', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Thái Dương', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Vũ Khúc', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
              { op: 'star_brightness_in', star: 'Thiên Phủ', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
            ],
          },
        ],
      },
      claimVi: 'Chính tinh miếu vượng tại Mệnh gặp Triệt Lộ đương đầu chủ về thiếu niên nhiều thử thách rèn giũa, từ sau tuổi ba mươi Triệt tháo gỡ mới bật dậy mạnh mẽ.',
      actionableAdviceVi: 'Xem giai đoạn dưới ba mươi tuổi là thời kỳ tích lũy nội công, không nản lòng trước các bước khởi đầu chậm nhịp.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Luận Tuần Triệt Đương Đầu',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' },
              { op: 'palace_has_flag', palace: 'Mệnh', flag: 'tuanTrung' },
            ],
          },
          {
            op: 'or',
            args: [
              { op: 'star_brightness_in', star: 'Liêm Trinh', palace: 'Mệnh', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Mệnh', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Phá Quân', palace: 'Mệnh', levels: ['Hãm'] },
              { op: 'star_brightness_in', star: 'Cự Môn', palace: 'Mệnh', levels: ['Hãm'] },
            ],
          },
        ],
      },
      claimVi: 'Chính tinh hãm địa tại Mệnh được Tuần Trung hoặc Triệt Lộ chế hóa ("Phản vi kỳ cách") giúp kìm hãm xung tính cực đoan, biến nghịch cảnh thành bản lĩnh tự chủ sắc bén.',
      actionableAdviceVi: 'Khai thác khả năng nhìn thấu mặt trái vấn đề để làm quản trị rủi ro, tái cấu trúc hoặc nghiên cứu chuyên sâu.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Tuần Triệt Chế Hãm',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: {
        op: 'or',
        args: [
          { op: 'palace_has_flag', palace: 'Tật Ách', flag: 'trietLo' },
          { op: 'palace_has_flag', palace: 'Tật Ách', flag: 'tuanTrung' },
        ],
      },
      claimVi: 'Tuần Trung hoặc Triệt Lộ đóng tại cung Tật Ách đóng vai trò màng chắn giảm nhẹ biến chứng bệnh lý nặng và giúp phục hồi nhanh khi gặp thầy gặp thuốc.',
      actionableAdviceVi: 'Không vì nhanh khỏi bệnh vặt mà chủ quan; vẫn nên duy trì khám tầm soát định kỳ hàng năm.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Luận Tuần Triệt Cung Tật Ách',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'phu_the',
      polarity: 'TRUNG',
      when: {
        op: 'or',
        args: [
          { op: 'palace_has_flag', palace: 'Phu Thê', flag: 'trietLo' },
          { op: 'palace_has_flag', palace: 'Phu Thê', flag: 'tuanTrung' },
        ],
      },
      claimVi: 'Tuần hoặc Triệt án ngữ cung Phu Thê báo hiệu duyên đầu khó thành hoặc cần trải qua khoảng cách địa lý/thời gian thử thách trước khi ổn định gia thất.',
      actionableAdviceVi: 'Chủ động lựa chọn kết hôn muộn khi sự nghiệp đã vững và tôn trọng không gian độc lập của người bạn đời.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Phu Thê Ngộ Tuần Triệt',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'dien',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'palace_has_flag', palace: 'Điền Trạch', flag: 'tuanTrung' },
          {
            op: 'not',
            arg: { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Điền Trạch' },
          },
        ],
      },
      claimVi: 'Tuần Trung đóng tại Điền Trạch cho thấy nhà đất mua ban đầu thường qua một nhịp chỉnh sửa thủ tục nhưng về trung - hậu vận giữ được cơ ngơi bền chặt.',
      actionableAdviceVi: 'Kiên nhẫn hoàn tất sổ sách pháp lý nhà đất trọn vẹn và nắm giữ dài hạn thay vì lướt sóng ngắn ngày.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Luận Cung Điền Trạch',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Địa Không', palace: 'Mệnh' },
          { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Địa Không - Địa Kiếp đồng cung tại Mệnh (Tỵ/Hợi đắc địa) tạo tư duy phá cách phi thường, dám nghĩ khác số đông nhưng biên độ thăng trầm cuộc đời rất lớn.',
      actionableAdviceVi: 'Áp dụng tư duy đột phá vào sáng chế công nghệ, nghệ thuật hoặc đầu tư mạo hiểm có trần rủi ro nghiêm ngặt, tuyệt đối giữ đạo lý bền gốc.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Không Kiếp Đắc Địa Tỵ Hợi',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'phuc',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Địa Không', palace: 'Phúc Đức' },
              { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Phúc Đức' },
            ],
          },
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Phúc Đức' },
        ],
      },
      claimVi: 'Không/Kiếp đi cùng Hóa Kỵ tại Phúc Đức phản ánh nội tâm dễ rơi vào trạng thái bất an cực đoan hoặc suy nghĩ bi quan khi gặp biến cố.',
      actionableAdviceVi: 'Thực hành thiền chánh niệm, tham vấn tâm lý khoa học và làm việc thiện thiết thực để neo giữ sự bình an tâm thức.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Phúc Đức Kiếp Không Kỵ',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'tat_ach',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Tật Ách' },
          {
            op: 'or',
            args: [
              { op: 'star_in_palace', star: 'Kình Dương', palace: 'Tật Ách' },
              { op: 'star_in_palace', star: 'Đà La', palace: 'Tật Ách' },
              { op: 'star_in_palace', star: 'Thiên Hình', palace: 'Tật Ách' },
            ],
          },
        ],
      },
      claimVi: 'Hóa Kỵ hội Kình/Đà hoặc Thiên Hình tại Tật Ách nhắc nhở cơ địa dễ có can thiệp tiểu phẫu/ngoại khoa hoặc viêm mãn tính cần điều trị dứt điểm.',
      actionableAdviceVi: 'Chủ động khám chuyên khoa sớm khi có triệu chứng bất thường, không tự ý dùng thuốc truyền miệng thiếu kiểm chứng.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Hình Kỵ Kình Đà Tật Ách',
    },

    // ── 7. Can Canh & Can Nhâm Cross-Silo Empirical Forks (12 rules) ─────
    {
      silo: 'nam-phai',
      stratum: 1,
      domain: 'phuc',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Phúc Đức' },
        ],
      },
      claimVi: '[Nam Phái · Tuổi Canh] Thiên Đồng Hóa Khoa tại tam phương Phúc Đức mang lại khả năng tự giải tỏa áp lực tinh thần và gặp tri thức thiện lành nâng đỡ.',
      actionableAdviceVi: 'Khi đối diện nghịch cảnh, hãy quay về bồi dưỡng học thuật và không gian gia đình để khôi phục sự sáng suốt.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Tứ Hóa Tuổi Canh (Đồng Khoa - Âm Kỵ)',
    },
    {
      silo: 'toan-thu',
      stratum: 1,
      domain: 'phuc',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Phúc Đức' },
        ],
      },
      claimVi: '[Toàn Thư · Tuổi Canh] Thiên Đồng Hóa Kỵ tại tam phương Phúc Đức cảnh báo tâm lý dễ bận lòng phiền muộn ngầm, hay lo nghĩ thay cho người thân.',
      actionableAdviceVi: 'Đối chiếu thực tế xem bản thân có hay mất ngủ vì chuyện tình cảm gia đình hay không để chọn phương pháp dưỡng tâm phù hợp.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thập Can Tứ Hóa Quyết (Âm Khoa - Đồng Kỵ)',
    },
    {
      silo: 'nam-phai',
      stratum: 1,
      domain: 'tai',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Tài Bạch' },
        ],
      },
      claimVi: '[Nam Phái · Tuổi Canh] Thái Âm Hóa Kỵ hội chiếu Tài Bạch nhắc nhở đề phòng thất thoát ngầm trong đầu tư điền sản hoặc hùn vốn với nữ giới.',
      actionableAdviceVi: 'Thẩm định pháp lý sổ đỏ và dòng tiền độc lập, tránh ký kết ủy thác tài chính dựa trên tình cảm cá nhân.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Tứ Hóa Tuổi Canh (Thái Âm Hóa Kỵ)',
    },
    {
      silo: 'toan-thu',
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Tài Bạch' },
        ],
      },
      claimVi: '[Toàn Thư · Tuổi Canh] Thái Âm Hóa Khoa hội chiếu Tài Bạch biểu trưng danh tiếng quản lý tài chính thanh lịch, tích lũy bền vững nhờ tri thức đầu tư.',
      actionableAdviceVi: 'Kiểm chứng lịch sử đầu tư thực tế của bản thân ở các năm Hợi - Tý để xác định nhánh Tứ Hóa ứng nghiệm.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thập Can Tứ Hóa Quyết (Thái Âm Hóa Khoa)',
    },
    {
      silo: 'nam-phai',
      stratum: 1,
      domain: 'menh',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
        ],
      },
      claimVi: '[Nam Phái · Tuổi Canh] Thái Âm Hóa Kỵ hội Mệnh báo hiệu thiếu thời dễ thiệt thòi tình cảm bên mẫu thân/nữ quyến hoặc thị lực mắt cần chăm sóc kỹ.',
      actionableAdviceVi: 'Chủ động chăm sóc sức khỏe mắt và học cách cởi mở giãi bày tâm tư với người thân.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Tứ Hóa Can Canh',
    },
    {
      silo: 'toan-thu',
      stratum: 1,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
        ],
      },
      claimVi: '[Toàn Thư · Tuổi Canh] Thái Âm Hóa Khoa hội Mệnh phú cho phong thái nho nhã, uy tín học thuật tinh tế và được nữ quý nhân trợ lực.',
      actionableAdviceVi: 'Phát huy thế mạnh nghiên cứu chuyên sâu và xây dựng hình ảnh chuyên gia điềm đạm, chuẩn mực.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · An Tứ Hóa Tinh Lệ',
    },
    {
      silo: 'nam-phai',
      stratum: 1,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Mệnh' },
        ],
      },
      claimVi: '[Nam Phái · Tuổi Canh] Thiên Đồng Hóa Khoa hội Mệnh giúp tính cách đôn hậu, ham học hỏi văn hóa nghệ thuật và có duyên hóa giải hiềm khích.',
      actionableAdviceVi: 'Đóng vai trò cầu nối hòa giải và phát triển tri thức nhân văn trong tập thể.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Luận Can Canh Thiên Đồng Hóa Khoa',
    },
    {
      silo: 'toan-thu',
      stratum: 1,
      domain: 'menh',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Mệnh' },
        ],
      },
      claimVi: '[Toàn Thư · Tuổi Canh] Thiên Đồng Hóa Kỵ hội Mệnh chỉ ra rằng phải qua vất vả tự lực buổi đầu và rèn tính kỷ luật mới gặt hái sự an nhàn.',
      actionableAdviceVi: 'Không trông chờ may mắn tự đến; dùng quy trình kỷ luật hàng ngày để thắng sức ỳ cảm xúc.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Luận Thiên Đồng Hóa Kỵ',
    },
    {
      silo: 'nam-phai',
      stratum: 1,
      domain: 'dien',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_palace', star: 'Thái Âm', palace: 'Điền Trạch' },
        ],
      },
      claimVi: '[Nam Phái · Tuổi Canh] Thái Âm Hóa Kỵ tọa Điền Trạch cảnh báo nhà ở dễ gặp vấn đề thấm ẩm, thiếu sáng hoặc vướng thủ tục đồng sở hữu.',
      actionableAdviceVi: 'Kiểm tra kỹ chống thấm thoát nước và sang tên tách thửa dứt điểm khi giao dịch bất động sản.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Điền Trạch Hóa Kỵ',
    },
    {
      silo: 'toan-thu',
      stratum: 1,
      domain: 'dien',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [6] },
          { op: 'star_in_palace', star: 'Thái Âm', palace: 'Điền Trạch' },
        ],
      },
      claimVi: '[Toàn Thư · Tuổi Canh] Thái Âm Hóa Khoa tọa Điền Trạch chủ về không gian sống thanh nhã, quy hoạch bài bản và gia phong êm ấm.',
      actionableAdviceVi: 'Thiết kế góc đọc sách và không gian tĩnh dưỡng tại gia để bồi đắp năng lượng sáng tạo.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Điền Trạch Thái Âm Hóa Khoa',
    },
    {
      silo: 'nam-phai',
      stratum: 1,
      domain: 'tai',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [8] },
          { op: 'star_in_tam_phuong', star: 'Thiên Phủ', palace: 'Tài Bạch' },
        ],
      },
      claimVi: '[Nam Phái · Tuổi Nhâm] Thiên Phủ Hóa Khoa hội Tài Bạch gia tăng năng lực quản trị kho tàng bài bản, giữ uy tín tài chính bền vững qua biến động.',
      actionableAdviceVi: 'Phát huy lợi thế quản lý quỹ chuẩn mực, dùng sự minh bạch sổ sách làm lá chắn bảo toàn gia sản.',
      classicalSource: 'Tử Vi Nghiệm Lý — Cụ Thiên Lương · Tứ Hóa Tuổi Nhâm (Thiên Phủ Hóa Khoa)',
    },
    {
      silo: 'toan-thu',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'year_stem_in', stems: [8] },
          { op: 'star_in_tam_phuong', star: 'Tả Phụ', palace: 'Quan Lộc' },
        ],
      },
      claimVi: '[Toàn Thư · Tuổi Nhâm] Tả Phụ Hóa Khoa hội Quan Lộc chủ về cộng sự đắc lực có trình độ chuyên môn cao cùng nâng bước tiến sự nghiệp.',
      actionableAdviceVi: 'Chú trọng tuyển chọn trợ lý và cộng sự giỏi chuyên môn để tạo thế liên minh học thuật - thực thi bền chặt.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thập Can Tứ Hóa Quyết (Nhâm: Tả Phụ Hóa Khoa)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_tam_phuong', star: 'Thiên Phủ', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Tướng', palace: 'Mệnh' },
          { op: 'not', arg: { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' } },
        ],
      },
      claimVi: 'Phủ Tướng Triều Viên hội chiếu cung Mệnh mang lại hậu thuẫn tài chính - nhân sự ổn định, trọng chữ tín và có lộc ăn ở sung túc bền lâu.',
      actionableAdviceVi: 'Giữ gìn uy tín cam kết trong mọi hợp tác dài hạn vì chữ tín chính là mạch nguồn tài lộc cốt lõi của cách cục này.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Cốt Tủy Phú (Phủ Tướng Triều Viên)',
    },
    {
      silo: 'nam-phai',
      stratum: 2,
      domain: 'menh',
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star: 'Kình Dương', palace: 'Mệnh' },
          { op: 'star_in_tam_phuong', star: 'Thiên Mã', palace: 'Mệnh' },
        ],
      },
      claimVi: 'Kình Dương tọa Mệnh hội Thiên Mã ("Mã đầu đới kiếm") tạo khí phách xông pha gan dạ nơi biên viễn thương trường nhưng dễ gặp va chạm nếu quá nôn nóng.',
      actionableAdviceVi: 'Rèn kỷ luật kiểm soát tốc độ và an toàn pháp lý - thân thể mỗi khi mở chiến dịch kinh doanh hoặc di chuyển xa.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Thái Vi Phú (Mã Đầu Đới Kiếm)',
    },
  ];


  const namPhaiClassics = [
  {
    "silo": "nam-phai",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "vo_chinh_dieu",
          "palace": "Mệnh",
          "value": true
        },
        {
          "op": "tam_khong_in_tam_phuong",
          "palace": "Mệnh",
          "minCount": 3
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Mệnh Vô Chính Diệu Đắc Tam Không] Tư duy khoáng đạt, không bị trói buộc bởi lối mòn cũ; biết tận dụng thời cơ đột phá ở những lĩnh vực mới mẻ hoặc phi truyền thống.",
    "actionableAdviceVi": "Giữ chữ tín và kiểm soát rủi ro pháp lý khi bứt phá nhanh, tránh nóng vội đốt cháy giai đoạn.",
    "classicalSource": "Tử Vi Đẩu Số Nam Phái — Tân Biên & Nghiệm Lý Toàn Thư (clean-room math predicate)",
    "hanziOriginal": "命無正曜，三空致富貴（週・截・地空・天空）。",
    "hanViet": "Mệnh Vô Chính Diệu, Tam Không trí phú quý (Tuần, Triệt, Địa Không, Thiên Không).",
    "literalMeaningVi": "Mệnh Vô Chính Diệu hội đủ ba trong bốn sao Không (Tuần Không, Triệt Không, Địa Không, Thiên Không) tại Mệnh hoặc Tam Phương tạo bước bứt phá.",
    "rarityPct": 4.665,
    "frequencyBps": 467,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "or",
          "args": [
            {
              "op": "star_brightness_in",
              "star": "Tử Vi",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Cơ",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thái Dương",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Vũ Khúc",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Đồng",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Liêm Trinh",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Phủ",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thái Âm",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Tham Lang",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Cự Môn",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Tướng",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Lương",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thất Sát",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Phá Quân",
              "palace": "Mệnh",
              "levels": [
                "Miếu",
                "Vượng"
              ]
            }
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "tuanTrung"
            },
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "trietLo"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Miếu Vượng Ngộ Tuần / Triệt (Tiền Trở Hậu Thông)] Năng lực thực chất rất tốt nhưng tuổi trẻ thường gặp rào cản khởi đầu hoặc chậm được ghi nhận; càng trưởng thành sau 30 tuổi càng vững vàng.",
    "actionableAdviceVi": "Kiên nhẫn tích lũy chiều sâu trong thập kỷ đầu sự nghiệp, tránh bỏ cuộc giữa chừng vì chậm kết quả.",
    "classicalSource": "紫微斗數全書 · 形性賦 (L189) & Nam Phái Tân Biên (math predicate)",
    "hanziOriginal": "星臨廟旺最怕空亡。",
    "hanViet": "Tinh lâm Miếu Vượng tối phạ Không Vong.",
    "literalMeaningVi": "Chính tinh Miếu hoặc Vượng thủ Mệnh gặp Tuần hoặc Triệt đóng tại cung Mệnh, giai đoạn đầu (trước 30 tuổi) thường gặp lực cản rồi mới thông suốt.",
    "rarityPct": 11.901,
    "frequencyBps": 1190,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_major_count",
          "palace": "Mệnh",
          "min": 1
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_brightness_in",
              "star": "Tử Vi",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Cơ",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thái Dương",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Vũ Khúc",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Đồng",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Liêm Trinh",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Phủ",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thái Âm",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Tham Lang",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Cự Môn",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Tướng",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thiên Lương",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thất Sát",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Phá Quân",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            }
          ]
        },
        {
          "op": "not",
          "arg": {
            "op": "or",
            "args": [
              {
                "op": "star_brightness_in",
                "star": "Tử Vi",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thiên Cơ",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thái Dương",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Vũ Khúc",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thiên Đồng",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Liêm Trinh",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thiên Phủ",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thái Âm",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Tham Lang",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Cự Môn",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thiên Tướng",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thiên Lương",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Thất Sát",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              },
              {
                "op": "star_brightness_in",
                "star": "Phá Quân",
                "palace": "Mệnh",
                "levels": [
                  "Miếu",
                  "Vượng",
                  "Đắc"
                ]
              }
            ]
          }
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "tuanTrung"
            },
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "trietLo"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Hãm Địa Phùng Tuần / Triệt — Phản Vi Kỳ Cách] Nhờ yếu tố tiết chế (Tuần/Triệt) giữ phanh kịp thời mà biến bất lợi ban đầu thành động lực tự rèn luyện, càng qua thử thách càng bản lĩnh.",
    "actionableAdviceVi": "Đón nhận kỷ luật và quy chuẩn như điểm tựa bảo vệ giúp bạn đi đường dài an toàn.",
    "classicalSource": "紫微斗數全書 · 太微賦 (L138) & Nam Phái Tân Biên (math predicate)",
    "hanziOriginal": "若逢敗地，扶持大有奇功。",
    "hanViet": "Nhược phùng bại địa, phù trì đại hữu kỳ công.",
    "literalMeaningVi": "Chính tinh lạc Hãm thủ Mệnh gặp Tuần hoặc Triệt đóng tại Mệnh lại giúp ngăn chế cái xấu, hóa giải bế tắc thành kỳ cách.",
    "rarityPct": 7.36,
    "frequencyBps": 736,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "tuanTrung"
            },
            {
              "op": "palace_has_flag",
              "palace": "Thân",
              "flag": "trietLo"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "trietLo"
            },
            {
              "op": "palace_has_flag",
              "palace": "Thân",
              "flag": "tuanTrung"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Mệnh Tuần Thân Triệt (hoặc Mệnh Triệt Thân Tuần)] Cuộc đời thường có bước ngoặt chuyển nghề hoặc thay đổi môi trường sống rõ rệt giữa tiền vận và hậu vận (sau tuổi 30).",
    "actionableAdviceVi": "Chủ động chuẩn bị kỹ năng chuyển đổi nghề nghiệp ở ngưỡng 30 tuổi để bước vào hậu vận chủ động.",
    "classicalSource": "Tử Vi Đẩu Số Nam Phái — Nghiệm Lý Toàn Thư & Tân Biên (math predicate)",
    "hanziOriginal": "身命分居旬空截空。",
    "hanViet": "Thân Mệnh phân cư Tuần Không Triệt Không.",
    "literalMeaningVi": "Cung Mệnh đóng Tuần (hoặc Triệt) và cung Thân đóng Triệt (hoặc Tuần), tạo thế chuyển đổi rõ giữa tiền vận (Mệnh) và hậu vận (Thân).",
    "rarityPct": 5.064,
    "frequencyBps": 506,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "thai_tue_tu_linh",
      "scope": "tam_phuong"
    },
    "claimVi": "[Nam Phái Phú Cổ · Vòng Thái Tuế Đắc Tứ Linh (Long – Phượng – Hổ – Cái)] Người có chính kiến, trọng lẽ phải và phong thái thanh lịch tự trọng (Thái Tuế – Tứ Linh), dễ được tin cậy ở vai trò chuyên gia hoặc quản lý chuẩn mực.",
    "actionableAdviceVi": "Giữ vững lý tưởng chính trực nhưng tránh khắt khe quá mức với đồng nghiệp có nhịp làm việc khác mình.",
    "classicalSource": "Tử Vi Nghiệm Lý Toàn Thư (Cụ Thiên Lương — math predicate)",
    "hanziOriginal": "太歲官符白虎，會龍池鳳閣華蓋。",
    "hanViet": "Thái Tuế Quan Phù Bạch Hổ, hội Long Trì Phượng Các Hoa Cái.",
    "literalMeaningVi": "Mệnh thuộc tam hợp Thái Tuế – Quan Phù – Bạch Hổ và Tam Phương Mệnh hội đủ Tứ Linh (Long Trì, Phượng Các, Bạch Hổ, Hoa Cái).",
    "rarityPct": 17.846,
    "frequencyBps": 1785,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "dien",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Điền Trạch",
          "branches": [
            1,
            7
          ]
        },
        {
          "op": "star_in_relative_palace",
          "star": "Thái Dương",
          "palace": "Điền Trạch",
          "relation": "opposite"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Thái Âm",
          "palace": "Điền Trạch",
          "relation": "opposite"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Nhật Nguyệt Chiếu Bích (Nam Phái — Đối Cung)] Tài sản và nhà cửa được ánh sáng âm dương từ bên ngoài chiếu rọi bồi đắp, thuận lợi phát triển bất động sản hoặc cơ nghiệp gia đình.",
    "actionableAdviceVi": "Mở rộng kết nối đối ngoại để thu hút nguồn lực đầu tư cho tài sản lâu dài.",
    "classicalSource": "Tử Vi Đẩu Số Tân Biên 19.1.5 (math predicate)",
    "hanziOriginal": "命或田宅居丑未，對宮日月同臨照璧。",
    "hanViet": "Mệnh hoặc Điền Trạch cư Sửu Mùi, đối cung Nhật Nguyệt đồng lâm chiếu bích.",
    "literalMeaningVi": "Cung Điền Trạch (hoặc Mệnh) tọa tại Sửu hoặc Mùi, đối cung có Thái Dương và Thái Âm đồng cung chiếu rọi vào.",
    "rarityPct": 1.495,
    "frequencyBps": 150,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "phu_the",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            0,
            11
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Tham Lang",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_tam_phuong",
              "star": "Đào Hoa",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Kình Dương",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Đà La",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Phiếm Thủy Đào Hoa (Tham Lang Tý Hợi + Kình/Đà/Đào Hoa)] Sức hút giao tiếp, nghệ thuật và duyên xã giao cực lớn, nhưng dễ xao nhãng cảm xúc nếu thiếu ranh giới rõ ràng.",
    "actionableAdviceVi": "Chuyển hóa năng lượng cảm xúc vào sáng tạo nghệ thuật, truyền thông hoặc thương mại dịch vụ và giữ kỷ luật đời sống riêng.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 太微賦 (L155) & Tân Biên (math predicate)",
    "hanziOriginal": "貪居亥子，名為泛水桃花（會羊陀桃花）。",
    "hanViet": "Tham cư Hợi Tý, danh vi Phiếm Thủy Đào Hoa (hội Dương Đà Đào Hoa).",
    "literalMeaningVi": "Tham Lang thủ Mệnh tại Tý hoặc Hợi hội Đào Hoa trong Tam Phương Tứ Chính hoặc đồng cung Kình Dương / Đà La (hai nhóm này loại trừ nhau về mặt đại số can chi).",
    "rarityPct": 0.724,
    "frequencyBps": 72,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            6
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Kình Dương",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Mã Đầu Đới Kiếm (Nam Phái — Kình Dương Cư Ngọ)] Khí chất mạnh mẽ, quyết liệt, dám xông pha vào việc khó hoặc lập nghiệp phương xa; cần tiết chế nóng nảy để giữ bền uy tín.",
    "actionableAdviceVi": "Hướng nghị lực mạnh vào thể thao, kỹ thuật cao, quản trị dự án áp lực lớn và rèn luyện sự bình tĩnh.",
    "classicalSource": "Tử Vi Đẩu Số Tân Biên 19.2.19 & 太微賦 (L146)",
    "hanziOriginal": "馬頭帶劍，鎮衛邊疆（南派取擎羊居午守命）。",
    "hanViet": "Mã Đầu Đới Kiếm, trấn vệ biên cương (Nam Phái thủ Kình Dương cư Ngọ thủ Mệnh).",
    "literalMeaningVi": "Kình Dương tọa thủ cung Mệnh tại Ngọ (cung Ngọ tượng Mã, Kình Dương tượng Kiếm), chủ uy dũng lập công ở môi trường thử thách.",
    "rarityPct": 1.807,
    "frequencyBps": 181,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Tử Vi",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Phủ",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Vũ Khúc",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Tướng",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Tử Phủ Vũ Tướng] Tổ hợp cân bằng giữa tầm nhìn điều hành (Tử Vi), năng lực giữ nguồn lực (Thiên Phủ), thực thi tài chính (Vũ Khúc) và chữ tín phò tá (Thiên Tướng).",
    "actionableAdviceVi": "Phát triển sự nghiệp quản trị doanh nghiệp, tài chính – ngân hàng hoặc điều hành tổ chức quy chuẩn.",
    "classicalSource": "Tử Vi Đẩu Số Nam Phái — Tân Biên (math predicate)",
    "hanziOriginal": "紫微天府武曲天相會命三方。",
    "hanViet": "Tử Vi Thiên Phủ Vũ Khúc Thiên Tướng hội Mệnh tam phương.",
    "literalMeaningVi": "Bốn chính tinh Tử Vi, Thiên Phủ, Vũ Khúc, Thiên Tướng hội tụ đủ trong Tam Phương Tứ Chính cung Mệnh.",
    "rarityPct": 12.608,
    "frequencyBps": 1261,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Cơ",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thái Âm",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Đồng",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Lương",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Cơ Nguyệt Đồng Lương] Ưa sự ổn định, quy trình mạch lạc, tư duy phân tích tinh tế và tinh thần hợp tác ôn hòa trong tổ chức.",
    "actionableAdviceVi": "Xây dựng chuyên môn sâu trong giáo dục, nghiên cứu, công nghệ, tài chính kế toán hoặc quản trị hệ thống.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 (L635) & Nam Phái Tân Biên",
    "hanziOriginal": "機月同梁作吏人。",
    "hanViet": "Cơ Nguyệt Đồng Lương tác lại nhân.",
    "literalMeaningVi": "Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương hội tụ trong Tam Phương Tứ Chính cung Mệnh.",
    "rarityPct": 12.436,
    "frequencyBps": 1244,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Thất Sát",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Phá Quân",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Tham Lang",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Liêm Trinh",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Sát Phá Liêm Tham (Trúc La Tam Hạn)] Tinh thần tiên phong, thích ứng nhanh với biến động, không ngại phá bỏ khuôn cũ để tạo giá trị mới.",
    "actionableAdviceVi": "Chọn lĩnh vực năng động (khởi nghiệp, chuyển đổi số, thương mại, kỹ thuật thực địa) và giữ cam kết hoàn thành đến cùng.",
    "classicalSource": "Tử Vi Đẩu Số Nam Phái — Tân Biên (math predicate)",
    "hanziOriginal": "七殺破軍貪狼廉貞會三方。",
    "hanViet": "Thất Sát Phá Quân Tham Lang Liêm Trinh hội Tam Phương.",
    "literalMeaningVi": "Thất Sát, Phá Quân, Tham Lang (kèm Liêm Trinh) hội tụ trong Tam Phương Tứ Chính cung Mệnh, chủ động biến, khai phá và cải cách.",
    "rarityPct": 17.048,
    "frequencyBps": 1705,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            2,
            8
          ]
        },
        {
          "op": "star_co_located",
          "stars": [
            "Cự Môn",
            "Thái Dương"
          ],
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Cự Nhật Đồng Lâm (Dần Thân)] Năng lực thuyết phục, giảng dạy, truyền thông và phân tích vấn đề sáng rõ; dễ tạo uy tín xã hội qua ngôn từ và tri thức.",
    "actionableAdviceVi": "Phát huy khả năng trình bày, giảng huấn hoặc ngoại giao; lưu ý lắng nghe nhiều hơn khi giữ vị thế cao.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 (L632) & Nam Phái Tân Biên",
    "hanziOriginal": "巨日同宮，官封三代。",
    "hanViet": "Cự Nhật đồng cung, quan phong tam đại.",
    "literalMeaningVi": "Cự Môn và Thái Dương đồng cung tại Mệnh (chỉ xảy ra tại Dần hoặc Thân).",
    "rarityPct": 1.325,
    "frequencyBps": 132,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Lộc Tồn",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Hóa Lộc",
              "palace": "Mệnh",
              "relation": "nhi_hop"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Lộc",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Lộc Tồn",
              "palace": "Mệnh",
              "relation": "nhi_hop"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Minh Lộc Ám Lộc / Uyên Ương Lộc Hội (Nam Phái — Nhị Hợp)] Nguồn thu chính (Minh Lộc) có dòng hỗ trợ ngầm từ đối tác, hậu phương hoặc nguồn thu phụ trợ (Ám Lộc Nhị Hợp).",
    "actionableAdviceVi": "Xây dựng cả kênh thu nhập chính quy lẫn mạng lưới đối tác tin cậy hỗ trợ song hành.",
    "classicalSource": "Tử Vi Đẩu Số Tân Biên 19.2.26 (math predicate)",
    "hanziOriginal": "祿存化祿分居命宮與六合宮（明祿暗祿）。",
    "hanViet": "Lộc Tồn Hóa Lộc phân cư Mệnh cung dữ Lục Hợp cung.",
    "literalMeaningVi": "Lộc Tồn thủ Mệnh và Hóa Lộc tại cung Nhị Hợp (13 - b) mod 12, hoặc ngược lại Hóa Lộc tại Mệnh và Lộc Tồn tại cung Nhị Hợp.",
    "rarityPct": 1.328,
    "frequencyBps": 133,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Tử Vi",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Tả Phụ",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Hữu Bật",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_tam_phuong",
              "star": "Văn Xương",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Văn Khúc",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_tam_phuong",
              "star": "Thiên Khôi",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Thiên Việt",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Quân Thần Khánh Hội (Nam Phái — Tam Phương)] Quy tụ đầy đủ ban tham mưu (Xương Khúc), thực thi (Tả Hữu) và quý nhân (Khôi Việt) quanh người đứng đầu (Tử Vi).",
    "actionableAdviceVi": "Phát huy nghệ thuật ủy quyền và kết nối nhân tài đa lĩnh vực.",
    "classicalSource": "Tử Vi Đẩu Số Tân Biên (Nam Phái — math predicate)",
    "hanziOriginal": "紫微守命，三方會齊左右昌曲魁鉞（及府相）。",
    "hanViet": "Tử Vi thủ Mệnh, Tam Phương hội tề Tả Hữu Xương Khúc Khôi Việt.",
    "literalMeaningVi": "Tử Vi thủ Mệnh, Tam Phương Tứ Chính hội Tả Phụ, Hữu Bật cùng Văn Xương/Văn Khúc hoặc Khôi/Việt.",
    "rarityPct": 0.16,
    "frequencyBps": 16,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Phủ",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Tướng",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Phủ Tướng Triều Viên (Nam Phái)] Nền tảng tài chính vững (Phủ) kết hợp tác phong chuẩn mực, giữ chữ tín (Tướng), mang lại sự ổn định nghề nghiệp lâu dài.",
    "actionableAdviceVi": "Xây dựng uy tín bền bỉ và quản trị nguồn lực thận trọng.",
    "classicalSource": "Tử Vi Đẩu Số Tân Biên (math predicate)",
    "hanziOriginal": "天府天相朝拱命宮（命坐寅申巳亥或三方會府相）。",
    "hanViet": "Thiên Phủ Thiên Tướng triều củng Mệnh cung.",
    "literalMeaningVi": "Thiên Phủ và Thiên Tướng đồng thời hội chiếu trong Tam Phương Tứ Chính cung Mệnh (hoặc phân thủ Tài – Quan).",
    "rarityPct": 25.231,
    "frequencyBps": 2523,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Hóa Lộc",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Hóa Quyền",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Hóa Khoa",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Tam Kỳ Gia Hội (Khoa – Quyền – Lộc)] Ba yếu tố tài lộc, quyền lực thực thi và danh tiếng tri thức hội tụ, tạo thuận lợi rõ rệt trong học vấn và thăng tiến.",
    "actionableAdviceVi": "Giữ tâm thế khiêm nhường và đóng góp giá trị thực để thành công không chỉ là hình thức.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 & Nam Phái Tân Biên",
    "hanziOriginal": "科權祿拱，名譽昭彰。",
    "hanViet": "Khoa Quyền Lộc củng, danh dự chiêu chương.",
    "literalMeaningVi": "Hóa Lộc, Hóa Quyền và Hóa Khoa cùng hội trong Tam Phương Tứ Chính cung Mệnh.",
    "rarityPct": 4.781,
    "frequencyBps": 478,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Mã",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_tam_phuong",
              "star": "Lộc Tồn",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Hóa Lộc",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Lộc Mã Giao Trì] Cơ hội kinh tế nảy sinh trong quá trình di chuyển, giao thương và mở rộng địa bàn hoạt động.",
    "actionableAdviceVi": "Chủ động nắm bắt cơ hội công tác xa hoặc giao dịch liên vùng.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 太微賦 & Nam Phái Tân Biên",
    "hanziOriginal": "祿馬最喜交馳。",
    "hanViet": "Lộc Mã tối hỉ giao trì.",
    "literalMeaningVi": "Thiên Mã và Lộc Tồn (hoặc Hóa Lộc) cùng hội trong Tam Phương Tứ Chính cung Mệnh.",
    "rarityPct": 18.5,
    "frequencyBps": 1850,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Tham Lang",
            "Hỏa Tinh"
          ],
          "palace": "Mệnh"
        },
        {
          "op": "star_brightness_in",
          "star": "Tham Lang",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng"
          ]
        },
        {
          "op": "star_brightness_in",
          "star": "Hỏa Tinh",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng",
            "Đắc"
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Tham Hỏa Tương Phùng (Nam Phái)] Khả năng tạo bước nhảy vọt đột xuất nhờ nhạy bén nắm bắt thời cơ và hành động dứt khoát.",
    "actionableAdviceVi": "Chuẩn bị sẵn nền tảng quản trị rủi ro để giữ vững thành quả sau cú bứt phá.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 & Nam Phái DiaBan.py",
    "hanziOriginal": "貪狼火星居廟旺，名鎮諸邦。",
    "hanViet": "Tham Lang Hỏa Tinh cư miếu vượng, danh trấn chư bang.",
    "literalMeaningVi": "Tham Lang (Miếu/Vượng) và Hỏa Tinh đồng cung thủ Mệnh (trong bảng Nam Phái giao nhau tại cung Thìn đắc địa của Hỏa Tinh).",
    "rarityPct": 0.08,
    "frequencyBps": 8,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Tham Lang",
            "Linh Tinh"
          ],
          "palace": "Mệnh"
        },
        {
          "op": "star_brightness_in",
          "star": "Tham Lang",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng"
          ]
        },
        {
          "op": "star_brightness_in",
          "star": "Linh Tinh",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng",
            "Đắc"
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Tham Linh Tương Phùng (Nam Phái)] Khả năng đột phá có tính toán chiến lược, biết chờ thời cơ chín muồi để tạo kết quả bất ngờ.",
    "actionableAdviceVi": "Giữ sự điềm tĩnh và minh bạch mục tiêu trong hợp tác dài hạn.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 (L629) & Nam Phái DiaBan.py",
    "hanziOriginal": "貪鈴並守，將相之名。",
    "hanViet": "Tham Linh tịnh thủ, tướng tướng chi danh.",
    "literalMeaningVi": "Tham Lang (Miếu/Vượng) và Linh Tinh đồng cung thủ Mệnh (đắc địa), chủ khả năng bứt phá bền bỉ và mưu lược.",
    "rarityPct": 0.068,
    "frequencyBps": 7,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Thiên Khôi",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thiên Việt",
              "palace": "Mệnh",
              "relation": "opposite"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Thiên Việt",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thiên Khôi",
              "palace": "Mệnh",
              "relation": "opposite"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Tọa Quý Hướng Quý (Khôi Việt Tọa Chiếu)] Nhân cách tự trọng đi kèm nhân duyên gặp người hướng dẫn, đối tác thiện chí trong công việc và học tập.",
    "actionableAdviceVi": "Chủ động giữ chữ tín và mở rộng giao lưu với cộng đồng chuyên môn.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 定貴局 #9 & Nam Phái Tân Biên",
    "hanziOriginal": "天魁天鉞，蓋世文章；坐貴向貴。",
    "hanViet": "Thiên Khôi Thiên Việt, cái thế văn chương; tọa Quý hướng Quý.",
    "literalMeaningVi": "Thiên Khôi thủ Mệnh và Thiên Việt ở đối cung Thiên Di (hoặc ngược lại).",
    "rarityPct": 4.606,
    "frequencyBps": 461,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                3
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Quan Lộc",
              "branches": [
                3
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Quan Lộc"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Nhật Chiếu Lôi Môn (Thái Dương Cư Mão)] Sinh khí vươn lên rạng rỡ kết hợp tinh thần chính trực (Nhật Lương tại Mão), rất hợp giáo dục, truyền thông, y khoa hoặc quản lý công.",
    "actionableAdviceVi": "Kiên trì theo đuổi giá trị chuẩn mực lâu dài và truyền cảm hứng cho tập thể.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 (L638) & Nam Phái Tân Biên",
    "hanziOriginal": "日照雷門，富貴榮華。",
    "hanViet": "Nhật chiếu Lôi Môn, phú quý vinh hoa.",
    "literalMeaningVi": "Thái Dương thủ Mệnh (hoặc Quan Lộc) tại cung Mão (phương Đông Lôi Môn).",
    "rarityPct": 1.735,
    "frequencyBps": 174,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            11
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Thái Âm",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Nguyệt Lãng Thiên Môn (Thái Âm Cư Hợi)] Tâm trí sáng suốt, thanh cao, nhạy cảm nghệ thuật hoặc tài chính bền vững.",
    "actionableAdviceVi": "Phát huy chiều sâu nghiên cứu và duy trì kế hoạch tài chính dài hạn.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 (L638) & Nam Phái Tân Biên",
    "hanziOriginal": "月朗天門，進爵封侯。",
    "hanViet": "Nguyệt lãng Thiên Môn, tiến tước phong hầu.",
    "literalMeaningVi": "Thái Âm thủ Mệnh tại cung Hợi (Thiên Môn), độ sáng Miếu địa cực đẹp.",
    "rarityPct": 0.86,
    "frequencyBps": 86,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            7
          ]
        },
        {
          "op": "vo_chinh_dieu",
          "palace": "Mệnh",
          "value": true
        },
        {
          "op": "star_in_relative_palace",
          "star": "Thái Dương",
          "palace": "Mệnh",
          "relation": "opposite"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Thái Âm",
          "palace": "Mệnh",
          "relation": "opposite"
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Minh Châu Xuất Hải (Mệnh Mùi Vô Chính Diệu)] Tư chất thông minh, tiếp thu nhanh từ môi trường và tỏa sáng bền vững khi bước ra xã hội.",
    "actionableAdviceVi": "Mạnh dạn giao lưu học hỏi ngoài phạm vi gia đình để kích hoạt thế đối cung.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 骨髓賦 (L634) & Nam Phái Tân Biên",
    "hanziOriginal": "三合明珠生旺地，穩步蟾宮。",
    "hanViet": "Tam hợp minh châu sinh vượng địa, ổn bộ Thiềm cung.",
    "literalMeaningVi": "Mệnh tại Mùi Vô Chính Diệu, đối cung Sửu có Thái Dương – Thái Âm đồng cung chiếu về.",
    "rarityPct": 0.881,
    "frequencyBps": 88,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            0,
            6
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Cự Môn",
          "palace": "Mệnh"
        },
        {
          "op": "palace_major_count",
          "palace": "Mệnh",
          "exact": 1
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_tam_phuong",
              "star": "Hóa Lộc",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Hóa Quyền",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Hóa Khoa",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Lộc Tồn",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Thạch Trung Ẩn Ngọc (Cự Môn Tý Ngọ + Khoa Quyền Lộc)] Tài năng nội hàm sâu sắc, trải qua rèn luyện thực tế càng sáng giá và có tiếng nói chuyên môn trọng lượng.",
    "actionableAdviceVi": "Chấp nhận quá trình mài giũa ban đầu và giữ thái độ khiêm nhường khi phát ngôn.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư (L1444) & Nam Phái Tân Biên",
    "hanziOriginal": "巨門子午科權祿，石中隱玉福興隆。",
    "hanViet": "Cự Môn Tý Ngọ Khoa Quyền Lộc, Thạch trung ẩn ngọc phúc hưng long.",
    "literalMeaningVi": "Cự Môn độc thủ Mệnh tại Tý hoặc Ngọ và Tam Phương hội ít nhất hai trong Tam Kỳ (Hóa Lộc, Hóa Quyền, Hóa Khoa) hoặc Lộc Tồn.",
    "rarityPct": 1.066,
    "frequencyBps": 107,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            5,
            11
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Địa Không",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Địa Kiếp",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Không Kiếp Đắc Địa Tỵ Hợi] Tư duy khác biệt, sáng tạo táo bạo và khả năng xoay chuyển tình thế nhanh trong lĩnh vực công nghệ, nghiên cứu hoặc nghệ thuật.",
    "actionableAdviceVi": "Dành phần lớn sáng tạo cho công việc chuyên môn và duy trì quỹ dự phòng an toàn.",
    "classicalSource": "Tử Vi Đẩu Số Nam Phái — DiaBan.py & Tân Biên (math predicate)",
    "hanziOriginal": "地空地劫居寅申巳亥（南派重巳亥）。",
    "hanViet": "Địa Không Địa Kiếp cư Dần Thân Tỵ Hợi (Nam Phái trọng Tỵ Hợi).",
    "literalMeaningVi": "Địa Không và Địa Kiếp tọa thủ Mệnh tại Tỵ (5) hoặc Hợi (11) (trong Nam Phái DiaBan.py, Không Kiếp đắc địa tại Tứ Sinh), giúp giảm tính phá tán và tăng sức sáng tạo đột phá.",
    "rarityPct": 1.358,
    "frequencyBps": 136,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 2,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "or",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Lộc Tồn",
                  "palace": "Mệnh"
                },
                {
                  "op": "sihua_in_palace",
                  "transform": "Hóa Lộc",
                  "palace": "Mệnh"
                }
              ]
            },
            {
              "op": "or",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Địa Không",
                  "palace": "Mệnh"
                },
                {
                  "op": "star_in_palace",
                  "star": "Địa Kiếp",
                  "palace": "Mệnh"
                },
                {
                  "op": "sihua_in_palace",
                  "transform": "Hóa Kỵ",
                  "palace": "Mệnh"
                }
              ]
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "or",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Lộc Tồn",
                  "palace": "Tài Bạch"
                },
                {
                  "op": "sihua_in_palace",
                  "transform": "Hóa Lộc",
                  "palace": "Tài Bạch"
                }
              ]
            },
            {
              "op": "or",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Địa Không",
                  "palace": "Tài Bạch"
                },
                {
                  "op": "star_in_palace",
                  "star": "Địa Kiếp",
                  "palace": "Tài Bạch"
                },
                {
                  "op": "sihua_in_palace",
                  "transform": "Hóa Kỵ",
                  "palace": "Tài Bạch"
                }
              ]
            }
          ]
        }
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Lộc Phùng Xung Phá (Lộc Gặp Không Kiếp / Kỵ)] Nguồn thu đến nhanh nhưng dễ phát sinh chi phí đột xuất hoặc tranh chấp hợp đồng nếu thiếu kiểm soát.",
    "actionableAdviceVi": "Áp dụng kỷ luật ngân sách chặt chẽ và rà soát kỹ pháp lý trước khi hùn hạp.",
    "classicalSource": "Tử Vi Đẩu Số Toàn Thư · 太微賦 (L134) & Nam Phái Tân Biên",
    "hanziOriginal": "祿逢沖破，吉處藏凶。",
    "hanViet": "Lộc phùng xung phá, cát xứ tàng hung.",
    "literalMeaningVi": "Lộc Tồn hoặc Hóa Lộc tại Mệnh/Tài Bạch gặp Địa Không, Địa Kiếp hoặc Hóa Kỵ đồng cung hay xung phá.",
    "rarityPct": 6.947,
    "frequencyBps": 695,
    "classicalStatus": "verified"
  },
  {
    "silo": "nam-phai",
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "year_stem_in",
      "stems": [
        6
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Phân Kỳ Tứ Hóa Can Canh (Nam Phái vs Toàn Thư)] Với người sinh năm Canh, điểm nhấn học thuật (Hóa Khoa) và điểm thử thách cần tháo gỡ (Hóa Kỵ) hoán đổi giữa Thiên Đồng (phúc tinh tâm lý) và Thái Âm (tài sản, mẫu thân).",
    "actionableAdviceVi": "So sánh cả hai góc nhìn khi tự chiêm nghiệm các năm vận động của Thái Âm và Thiên Đồng.",
    "classicalSource": "specs/axioms/nam-phai.json vs specs/axioms/toan-thu.json",
    "hanziOriginal": "庚干四化：陽武同陰 vs 陽武陰同。",
    "hanViet": "Canh can Tứ Hóa: Dương Vũ Đồng Âm vs Dương Vũ Âm Đồng.",
    "literalMeaningVi": "Người tuổi Canh (tận cùng năm dương lịch số 0): Nam Phái an Thiên Đồng Hóa Khoa, Thái Âm Hóa Kỵ; Toàn Thư an Thái Âm Hóa Khoa, Thiên Đồng Hóa Kỵ.",
    "rarityPct": 10.421,
    "frequencyBps": 1042,
    "classicalStatus": "disputed"
  },
  {
    "silo": "nam-phai",
    "stratum": 1,
    "domain": "quan",
    "polarity": "TRUNG",
    "when": {
      "op": "year_stem_in",
      "stems": [
        8
      ]
    },
    "claimVi": "[Nam Phái Phú Cổ · Phân Kỳ Tứ Hóa Can Nhâm (Nam Phái vs Toàn Thư)] Với người sinh năm Nhâm, Hóa Khoa rơi vào Thiên Phủ (Nam Phái — uy tín quản trị kho tàng, ổn định) hay Tả Phụ (Toàn Thư — uy tín qua cộng sự, phò tá).",
    "actionableAdviceVi": "Đối chiếu cung vị của cả Thiên Phủ và Tả Phụ trên lá số để thấy rõ kênh quý nhân trợ lực.",
    "classicalSource": "specs/axioms/nam-phai.json vs specs/axioms/toan-thu.json",
    "hanziOriginal": "壬干四化：梁紫府武 vs 梁紫輔武。",
    "hanViet": "Nhâm can Tứ Hóa: Lương Tử Phủ Vũ vs Lương Tử Phụ Vũ.",
    "literalMeaningVi": "Người tuổi Nhâm (tận cùng năm dương lịch số 2): Nam Phái an Thiên Phủ Hóa Khoa; Toàn Thư an Tả Phụ Hóa Khoa.",
    "rarityPct": 9.93,
    "frequencyBps": 993,
    "classicalStatus": "disputed"
  },
  {
    "silo": "nam-phai",
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "vo_chinh_dieu",
      "palace": "Mệnh",
      "value": true
    },
    "claimVi": "[Nam Phái Phú Cổ · Mệnh Vô Chính Diệu Tá Đối Cung] Cung Mệnh không có Chính tinh tọa thủ, tư chất linh hoạt tiếp thu mạnh từ môi trường và mượn trọn hệ Chính tinh đối cung Thiên Di để định hình phong thái hành xử.",
    "actionableAdviceVi": "Chủ động chọn môi trường học thuật, cộng sự hoặc lập nghiệp xa quê để mượn lực Chính tinh đối cung Thiên Di và tận dụng Tuần/Triệt nếu hội chiếu.",
    "classicalSource": "Tử Vi Đẩu Số Tân Biên & Đẩu Số Cốt Tủy Phú (Mệnh Vô Chính Diệu)",
    "hanziOriginal": "命無正曜，借對宮安星。",
    "hanViet": "Mệnh Vô Chính Diệu, tá đối cung an tinh.",
    "literalMeaningVi": "Cung Mệnh không có Chính tinh tọa thủ, cần mượn Chính tinh đối cung Thiên Di chiếu về và đối chiếu Tuần/Triệt/Tam Không.",
    "rarityPct": 16.343,
    "frequencyBps": 1634,
    "classicalStatus": "verified"
  }
];

  return [...raw, ...namPhaiClassics].map((r, i) => ({

    id: `VM-CC-${String(i + 1).padStart(3, '0')}`,
    ...r,
  }));
}
