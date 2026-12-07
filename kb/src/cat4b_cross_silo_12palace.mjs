/**
 * Category 4b: Mở Rộng Giao Thoa Song Kiếm Tử Vi × Bát Tự Trên Toàn Bộ 12 Cung (144 Rules, silo: "cross")
 * 100% Clean-Room MIT Synthesis from Public-Domain Classics:
 * - 《紫微斗數全書》 卷二 十二宮論 (zh_ziwei_doushu_quanshu.md:2190-3282)
 * - 《淵海子平》 六親總篇 (zh_bazi_yuan_hai_zi_ping.md:887-1017) & 《滴天髓》 (zh_bazi_di_tian_sui.md)
 *
 * 12 Cross-Silo rules × 12 Palaces = 144 rules (`VM-CR-049..192`), ensuring every single
 * palace (including `huynh_de`, `tu_tuc`, `no_boc`, `phu_mau`) has deep Tử Vi × Bát Tự
 * cross-verification rules!
 */

const PALACE_CROSS_SPECS = [
  {
    palace: 'Mệnh',
    domain: 'menh',
    topicVi: 'cốt cách bản mệnh và nội lực tự chủ',
    brightStars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương', 'Thái Âm', 'Vũ Khúc'],
    dimStars: ['Thiên Cơ', 'Cự Môn', 'Thất Sát', 'Phá Quân', 'Tham Lang'],
    tenGodPos: 'Chính Ấn',
    tenGodNeg: 'Thất Sát',
    refLine: '2190',
  },
  {
    palace: 'Huynh Đệ',
    domain: 'huynh_de',
    topicVi: 'tình cảm và sự tương trợ anh chị em',
    brightStars: ['Thiên Cơ', 'Thiên Lương', 'Thiên Đồng', 'Thái Âm', 'Thiên Phủ'],
    dimStars: ['Vũ Khúc', 'Liêm Trinh', 'Cự Môn', 'Thất Sát', 'Phá Quân'],
    tenGodPos: 'Tỷ Kiên',
    tenGodNeg: 'Kiếp Tài',
    refLine: '2941',
  },
  {
    palace: 'Phu Thê',
    domain: 'phu_the',
    topicVi: 'hòa khí hôn nhân và sự đồng hành bạn đời',
    brightStars: ['Thái Âm', 'Thái Dương', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Đồng'],
    dimStars: ['Vũ Khúc', 'Thất Sát', 'Phá Quân', 'Cự Môn', 'Tham Lang'],
    tenGodPos: 'Chính Tài',
    tenGodNeg: 'Thương Quan',
    refLine: '2966',
  },
  {
    palace: 'Tử Tức',
    domain: 'tu_tuc',
    topicVi: 'đường con cái và phương pháp giáo dục thế hệ sau',
    brightStars: ['Thiên Đồng', 'Thái Dương', 'Thái Âm', 'Thiên Phủ', 'Thiên Lương'],
    dimStars: ['Cự Môn', 'Vũ Khúc', 'Thất Sát', 'Phá Quân', 'Liêm Trinh'],
    tenGodPos: 'Thực Thần',
    tenGodNeg: 'Thất Sát',
    refLine: '2993',
  },
  {
    palace: 'Tài Bạch',
    domain: 'tai',
    topicVi: 'năng lực sinh tài và giữ gìn nguồn vốn',
    brightStars: ['Vũ Khúc', 'Thiên Phủ', 'Thái Âm', 'Tử Vi', 'Thái Dương'],
    dimStars: ['Phá Quân', 'Tham Lang', 'Cự Môn', 'Thiên Cơ', 'Thất Sát'],
    tenGodPos: 'Chính Tài',
    tenGodNeg: 'Kiếp Tài',
    refLine: '3028',
  },
  {
    palace: 'Tật Ách',
    domain: 'tat_ach',
    topicVi: 'nền tảng thể trạng và sức đề kháng thân tâm',
    brightStars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương', 'Thiên Đồng', 'Thiên Tướng'],
    dimStars: ['Thiên Cơ', 'Thái Dương', 'Liêm Trinh', 'Thất Sát', 'Phá Quân'],
    tenGodPos: 'Chính Ấn',
    tenGodNeg: 'Thiên Ấn',
    refLine: '3060',
  },
  {
    palace: 'Thiên Di',
    domain: 'thien_di',
    topicVi: 'vận ngoại giao và cơ hội lập nghiệp phương xa',
    brightStars: ['Thái Dương', 'Thiên Cơ', 'Thiên Tướng', 'Thiên Lương', 'Tử Vi'],
    dimStars: ['Cự Môn', 'Thái Âm', 'Thất Sát', 'Phá Quân', 'Liêm Trinh'],
    tenGodPos: 'Thiên Tài',
    tenGodNeg: 'Thất Sát',
    refLine: '3086',
  },
  {
    palace: 'Nô Bộc',
    domain: 'no_boc',
    topicVi: 'chất lượng vòng bạn bè và đội ngũ cộng sự',
    brightStars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương', 'Thiên Đồng', 'Thiên Tướng'],
    dimStars: ['Thái Dương', 'Cự Môn', 'Thất Sát', 'Phá Quân', 'Tham Lang'],
    tenGodPos: 'Tỷ Kiên',
    tenGodNeg: 'Kiếp Tài',
    refLine: '3113',
  },
  {
    palace: 'Quan Lộc',
    domain: 'quan',
    topicVi: 'lộ trình sự nghiệp và vị thế quản trị',
    brightStars: ['Tử Vi', 'Thái Dương', 'Vũ Khúc', 'Thiên Tướng', 'Liêm Trinh'],
    dimStars: ['Thiên Cơ', 'Cự Môn', 'Thiên Đồng', 'Phá Quân', 'Tham Lang'],
    tenGodPos: 'Chính Quan',
    tenGodNeg: 'Thất Sát',
    refLine: '3140',
  },
  {
    palace: 'Điền Trạch',
    domain: 'dien',
    topicVi: 'khả năng an cư và tích lũy bất động sản',
    brightStars: ['Thiên Phủ', 'Thái Âm', 'Tử Vi', 'Vũ Khúc', 'Thiên Lương'],
    dimStars: ['Thiên Cơ', 'Cự Môn', 'Phá Quân', 'Thất Sát', 'Liêm Trinh'],
    tenGodPos: 'Chính Tài',
    tenGodNeg: 'Kiếp Tài',
    refLine: '3190',
  },
  {
    palace: 'Phúc Đức',
    domain: 'phuc',
    topicVi: 'đời sống tinh thần và chiều sâu phúc ấm',
    brightStars: ['Thiên Đồng', 'Thiên Lương', 'Thiên Phủ', 'Thái Âm', 'Tử Vi'],
    dimStars: ['Thiên Cơ', 'Cự Môn', 'Thất Sát', 'Phá Quân', 'Tham Lang'],
    tenGodPos: 'Thực Thần',
    tenGodNeg: 'Thiên Ấn',
    refLine: '3216',
  },
  {
    palace: 'Phụ Mẫu',
    domain: 'phu_mau',
    topicVi: 'sự bảo trợ gia phong và gắn kết cùng song thân',
    brightStars: ['Thiên Lương', 'Thái Dương', 'Thái Âm', 'Thiên Phủ', 'Tử Vi'],
    dimStars: ['Thiên Cơ', 'Vũ Khúc', 'Liêm Trinh', 'Thất Sát', 'Phá Quân'],
    tenGodPos: 'Chính Ấn',
    tenGodNeg: 'Thiên Tài',
    refLine: '3246',
  },
];

function orStarsBright(stars, palace) {
  return {
    op: 'or',
    args: stars.map((star) => ({
      op: 'star_brightness_in',
      star,
      palace,
      levels: ['Miếu', 'Vượng', 'Đắc'],
    })),
  };
}

function orStarsDim(stars, palace) {
  return {
    op: 'or',
    args: stars.map((star) => ({
      op: 'star_brightness_in',
      star,
      palace,
      levels: ['Hãm'],
    })),
  };
}

export function buildCat4bCrossSilo12PalaceRules() {
  const rules = [];
  let idx = 49;
  const nextId = () => `VM-CR-${String(idx++).padStart(3, '0')}`;

  for (const spec of PALACE_CROSS_SPECS) {
    const p = spec.palace;
    const d = spec.domain;
    const src = `紫微斗數全書 · 卷二 (${p}:${spec.refLine}) × 淵海子平 · 六親總篇`;

    // 1. Bright Major Stars + Bát Tự Thân Vượng (Song Kiếm Hợp Bích)
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [orStarsBright(spec.brightStars, p), { op: 'bazi_strength_is', value: 'THAN_VUONG' }],
      },
      claimVi: `[Song Kiếm Hợp Bích · ${p}] Chính tinh đắc vị tại cung ${p} cộng hưởng nền Bát Tự Thân Vượng: nội lực dồi dào giúp chủ động dẫn dắt và phát huy trọn vẹn ${spec.topicVi}.`,
      actionableAdviceVi: `Tận dụng thế chủ động sẵn có để đặt mục tiêu dài hạn rõ ràng và chia sẻ nguồn lực nâng đỡ ${spec.topicVi}.`,
      classicalSource: `${src} · Cát Tinh × Thân Vượng`,
    });

    // 2. Bright Major Stars + Bát Tự Thân Nhược (Hữu Khí Cần Trợ Lực)
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [orStarsBright(spec.brightStars, p), { op: 'bazi_strength_is', value: 'THAN_NHUOC' }],
      },
      claimVi: `[Giao Thoa Cân Bằng · ${p}] Cung ${p} có chính tinh sáng nâng đỡ nhưng Bát Tự Thân Nhược: khung cảnh thuận lợi sẵn có song cần giữ sức bền và chọn cộng sự tin cậy cho ${spec.topicVi}.`,
      actionableAdviceVi: `Không nên tự ôm đồm vượt ngưỡng thể lực; hãy mượn lực hệ thống và người đồng hành để tối ưu ${spec.topicVi}.`,
      classicalSource: `${src} · Cát Tinh × Thân Nhược`,
    });

    // 3. Dim Major Stars + Bát Tự Thân Nhược (Giao Thoa Cảnh Báo)
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [orStarsDim(spec.dimStars, p), { op: 'bazi_strength_is', value: 'THAN_NHUOC' }],
      },
      claimVi: `[Giao Thoa Cảnh Báo · ${p}] Chính tinh thất địa tại cung ${p} trùng nhịp Bát Tự Thân Nhược: biên độ chịu áp lực mỏng, dễ phát sinh mệt mỏi hoặc khúc mắc trong ${spec.topicVi}.`,
      actionableAdviceVi: `Giữ nguyên tắc phòng thủ an toàn, tránh quyết định nóng vội và chủ động bồi dưỡng nội lực bảo vệ ${spec.topicVi}.`,
      classicalSource: `${src} · Hãm Tinh × Thân Nhược`,
    });

    // 4. Dim Major Stars + Bát Tự Thân Vượng (Tự Lực Hóa Giải)
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [orStarsDim(spec.dimStars, p), { op: 'bazi_strength_is', value: 'THAN_VUONG' }],
      },
      claimVi: `[Giao Thoa Chế Hóa · ${p}] Cung ${p} có chính tinh hãm nhưng Bát Tự Thân Vượng đủ sức gánh thử thách: biến động buổi đầu trở thành lò rèn bản lĩnh cho ${spec.topicVi}.`,
      actionableAdviceVi: `Dùng sự điềm tĩnh và kỷ luật dài hạn để hóa giải từng nút thắt thay vì đối đầu cứng nhắc trong ${spec.topicVi}.`,
      classicalSource: `${src} · Hãm Tinh × Thân Vượng`,
    });

    // 5. Vô Chính Diệu + Bát Tự Thân Vượng/Cân Bằng
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'vo_chinh_dieu', palace: p, value: true },
          {
            op: 'or',
            args: [
              { op: 'bazi_strength_is', value: 'THAN_VUONG' },
              { op: 'bazi_strength_is', value: 'CAN_BANG' },
            ],
          },
        ],
      },
      claimVi: `[Song Kiếm Hợp Bích · ${p} VCD] Cung ${p} Vô Chính Diệu linh hoạt mượn lực đối cung kết hợp Bát Tự vững khí: dễ thích ứng khéo léo theo từng hoàn cảnh để vun đắp ${spec.topicVi}.`,
      actionableAdviceVi: `Chọn lọc môi trường và những mối quan hệ chuẩn mực xung quanh để kích hoạt tối đa sự linh hoạt của ${spec.topicVi}.`,
      classicalSource: `${src} · Vô Chính Diệu × Bát Tự Vững Khí`,
    });

    // 6. Vô Chính Diệu + Bát Tự Thân Nhược
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'vo_chinh_dieu', palace: p, value: true },
          { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
        ],
      },
      claimVi: `[Giao Thoa Cảnh Báo · ${p} VCD] Cung ${p} Vô Chính Diệu gặp Bát Tự Thân Nhược: phương diện ${spec.topicVi} dễ chịu chi phối từ ngoại cảnh nếu thiếu nguyên tắc ranh giới ổn định.`,
      actionableAdviceVi: `Thiết lập thói quen định kỳ vững chắc và chọn người cố vấn tin cậy làm điểm tựa cho ${spec.topicVi}.`,
      classicalSource: `${src} · Vô Chính Diệu × Thân Nhược`,
    });

    // 7. Hóa Lộc / Hóa Khoa + Positive Ten God
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: p },
              { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: p },
            ],
          },
          { op: 'bazi_has_ten_god', tenGod: spec.tenGodPos },
        ],
      },
      claimVi: `[Song Kiếm Hợp Bích · ${p} Lộc Khoa] Hóa Lộc hoặc Hóa Khoa nhập cung ${p} đồng điệu ${spec.tenGodPos} trong Bát Tự: tạo thiện duyên rõ nét, tăng uy tín và nguồn lực thuận lợi cho ${spec.topicVi}.`,
      actionableAdviceVi: `Phát huy sự minh bạch, chữ tín và tinh thần chia sẻ để nhân rộng giá trị lâu dài cho ${spec.topicVi}.`,
      classicalSource: `${src} · Tứ Hóa Lộc Khoa × ${spec.tenGodPos}`,
    });

    // 8. Hóa Kỵ + Sensitive Ten God
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'HUNG',
      when: {
        op: 'and',
        args: [
          { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: p },
          { op: 'bazi_has_ten_god', tenGod: spec.tenGodNeg },
        ],
      },
      claimVi: `[Giao Thoa Cảnh Báo · ${p} Hóa Kỵ] Hóa Kỵ cư cung ${p} giao thoa cùng ${spec.tenGodNeg} trong Tứ Trụ: dễ nảy sinh áp lực cầu toàn, va chạm lời nói hoặc vướng mắc tâm lý quanh ${spec.topicVi}.`,
      actionableAdviceVi: `Giải quyết sớm các khác biệt bằng đối thoại bình tĩnh, văn bản rõ ràng và không giữ chấp niệm trong ${spec.topicVi}.`,
      classicalSource: `${src} · Hóa Kỵ × ${spec.tenGodNeg}`,
    });

    // 9. Tả Phụ/Hữu Bật/Văn Xương/Văn Khúc in Tam Phương + Positive Ten God
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Tả Phụ', palace: p },
              { op: 'star_in_tam_phuong', star: 'Hữu Bật', palace: p },
              { op: 'star_in_tam_phuong', star: 'Văn Xương', palace: p },
              { op: 'star_in_tam_phuong', star: 'Văn Khúc', palace: p },
            ],
          },
          { op: 'bazi_has_ten_god', tenGod: spec.tenGodPos },
        ],
      },
      claimVi: `[Song Kiếm Hợp Bích · ${p} Cát Hội] Tam phương cung ${p} hội Tả Hữu Xương Khúc đồng ứng ${spec.tenGodPos} Bát Tự: có quý nhân, tri thức và mạng lưới tương trợ vững bền cho ${spec.topicVi}.`,
      actionableAdviceVi: `Chủ động trau dồi chuyên môn và duy trì tương tác đều đặn với những cộng sự cùng giá trị trong ${spec.topicVi}.`,
      classicalSource: `${src} · Phụ Bật Xương Khúc × ${spec.tenGodPos}`,
    });

    // 10. Tuần Trung / Triệt Lộ + Spring/Summer vs Autumn/Winter Điều Hậu (Warm half-year)
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'palace_has_flag', palace: p, flag: 'tuanTrung' },
              { op: 'palace_has_flag', palace: p, flag: 'trietLo' },
            ],
          },
          { op: 'month_branch_in', branches: [2, 3, 4, 5, 6, 7] },
        ],
      },
      claimVi: `[Giao Thoa Điều Hậu · ${p} Xuân Hạ] Cung ${p} có Tuần hoặc Triệt án ngữ đi cùng Bát Tự sinh tiết Xuân–Hạ dương khí vượng: nhịp khởi phát cần độ lắng chín muồi mới bứt phá bền ở ${spec.topicVi}.`,
      actionableAdviceVi: `Tiết chế sự nóng vội trước tuổi ba mươi, ưu tiên xây dựng nền tảng chắc chắn từng bước cho ${spec.topicVi}.`,
      classicalSource: `${src} · Tuần Triệt × Xuân Hạ Lệnh`,
    });

    // 11. Tuần Trung / Triệt Lộ + Autumn/Winter Điều Hậu (Cool half-year)
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'palace_has_flag', palace: p, flag: 'tuanTrung' },
              { op: 'palace_has_flag', palace: p, flag: 'trietLo' },
            ],
          },
          { op: 'month_branch_in', branches: [8, 9, 10, 11, 0, 1] },
        ],
      },
      claimVi: `[Giao Thoa Điều Hậu · ${p} Thu Đông] Cung ${p} gặp Tuần hoặc Triệt kết hợp Bát Tự sinh tiết Thu–Đông âm khí tĩnh: xu hướng thận trọng kín đáo giúp bảo toàn gốc rễ cho ${spec.topicVi}.`,
      actionableAdviceVi: `Chủ động mở rộng giao tiếp ấm áp và tạo động lực hành động đều đặn để khai thông ${spec.topicVi}.`,
      classicalSource: `${src} · Tuần Triệt × Thu Đông Lệnh`,
    });

    // 12. Lộc Tồn / Thiên Mã in Tam Phương + Yang vs Yin Day Master Balance
    rules.push({
      id: nextId(),
      silo: 'cross',
      stratum: 2,
      domain: d,
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          {
            op: 'or',
            args: [
              { op: 'star_in_tam_phuong', star: 'Lộc Tồn', palace: p },
              { op: 'star_in_tam_phuong', star: 'Thiên Mã', palace: p },
            ],
          },
          { op: 'day_stem_in', stems: [0, 2, 4, 6, 8] },
        ],
      },
      claimVi: `[Song Kiếm Hợp Bích · ${p} Lộc Mã] Tam phương cung ${p} đắc Lộc Tồn hoặc Thiên Mã kết hợp Nhật chủ Dương Can (Giáp–Bính–Mậu–Canh–Nhâm): giàu năng lượng mở rộng và kiến tạo thực tế cho ${spec.topicVi}.`,
      actionableAdviceVi: `Nắm bắt cơ hội dịch chuyển, hợp tác liên vùng và gắn tăng trưởng với kỷ luật giữ thành quả trong ${spec.topicVi}.`,
      classicalSource: `${src} · Lộc Mã Tam Phương × Dương Can Nhật Chủ`,
    });
  }

  return rules;
}
