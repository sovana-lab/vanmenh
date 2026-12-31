/**
 * Clean-Room Vietnamese Cultural & Seasonal Almanac Notes
 * ---------------------------------------------------------------------------
 * Original Apache-2.0 synthesis grounded in public-domain classical calendar
 * methodology (Hiệp Kỷ Biện Phương Thư / Ngọc Hạp Thông Thư) and Vietnamese
 * traditional customs documented in cultural heritage literature (Đất Lề Quê Thói).
 *
 * Strict clean-room & editorial standards:
 * - ZERO APK-derived data, ZERO verbatim copyrighted prose.
 * - ZERO fatalism, coercion, or superstition (no predictive doom or ritual fear).
 * - NFC-normalized Vietnamese UTF-8 text.
 */

export const VN_ALMANAC_METHODOLOGY_PROVENANCE = Object.freeze({
  id: 'vn-cultural-almanac-clean-room-v1',
  license: 'Apache-2.0',
  astronomicalEngine: 'sovana-geo-time (JPL DE440s ephemeris + Vietnam historical timezones)',
  culturalSources: [
    'Hiệp Kỷ Biện Phương Thư (công thức lịch pháp cổ điển phạm vi công cộng)',
    'Văn hóa cổ truyền Việt Nam & phong tục bốn mùa (tổng hợp độc lập theo truyền thống Đất Lề Quê Thói)',
  ],
  editorialPolicy:
    'Mô tả khách quan giá trị văn hóa, nhịp sinh hoạt theo mùa và tinh thần chủ động; không định mệnh cực đoan, không mê tín dị đoan.',
});

export const VN_LUNAR_FESTIVALS = Object.freeze([
  {
    id: 'LN-23-12',
    day: 23,
    month: 12,
    name: 'Lễ Tiễn Ông Công Ông Táo (23 tháng Chạp)',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Dịp kết thúc năm lao động và khởi đầu tuần chuẩn bị đón Tết trong gia đình Việt, đề cao sự gọn gàng, hòa thuận nơi bếp lửa và nếp sống ngay thẳng.',
    traditionalCustomsVi:
      'Dọn dẹp gian bếp, lau tỉa bàn thờ, chuẩn bị mâm cơm gia đình giản dị và thả cá chép ở sông hồ để gìn giữ ý nghĩa phóng sinh, bảo vệ môi trường nước.',
    seasonalNoteVi: 'Cuối tiết Đại Hàn, thời tiết chuyển sang chuẩn bị đón Lập Xuân.',
  },
  {
    id: 'LN-30-12-TAT-NIEN',
    day: 30,
    month: 12,
    fallbackDayIfShortMonth: 29,
    name: 'Lễ Tất Niên & Chiều Cuối Năm',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Khoảnh khắc sum họp gia đình sau một năm bôn ba, bày tỏ lòng hiếu kính với tổ tiên và khép lại những bộn bề cũ trong tinh thần thanh thản.',
    traditionalCustomsVi:
      'Sửa soạn mâm cơm Tất Niên với các món cổ truyền vùng miền, chăm chút phần mộ gia tộc và quây quần bữa cơm đoàn viên.',
    seasonalNoteVi: 'Ngày cuối tháng Chạp (30 Âm lịch năm đủ hoặc 29 Âm lịch năm thiếu).',
  },
  {
    id: 'LN-30-12-GIAO-THUA',
    day: 30,
    month: 12,
    fallbackDayIfShortMonth: 29,
    name: 'Đêm Giao Thừa (Lễ Trừ Tịch)',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Thời khắc chuyển giao giữa năm cũ và năm mới, gửi gắm mong ước bình an, sức khỏe và sự hòa hợp cho gia đình cùng cộng đồng.',
    traditionalCustomsVi:
      'Đón giao thừa vào giờ Tý trong không khí trang nghiêm, trao lời chúc tốt đẹp đầu xuân và giữ tâm thế tích cực cho chặng đường mới.',
    seasonalNoteVi: 'Giờ Tý chuyển tiếp sang mùng 1 tháng Giêng.',
  },
  {
    id: 'LN-01-01',
    day: 1,
    month: 1,
    name: 'Mùng Một Tết Nguyên Đán (Tết Cha)',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Ngày đầu tiên của năm Âm lịch theo truyền thống Việt Nam, tôn vinh cội nguồn gia đình bên nội, sự hiếu đễ và niềm hy vọng vào khởi đầu mới.',
    traditionalCustomsVi:
      'Thắp hương tưởng nhớ gia tiên, chúc Tết ông bà cha mẹ, mừng tuổi trẻ nhỏ và người cao tuổi, mở đầu năm mới bằng lời nói hòa nhã.',
    seasonalNoteVi: 'Thường rơi vào khoảng giữa tiết Đại Hàn đến Vũ Thủy.',
  },
  {
    id: 'LN-02-01',
    day: 2,
    month: 1,
    name: 'Mùng Hai Tết (Tết Mẹ)',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Nếp truyền thống "Mùng Một Tết Cha, Mùng Hai Tết Mẹ" thể hiện sự trân trọng hai bên nội ngoại và gắn kết tình thân họ hàng.',
    traditionalCustomsVi:
      'Về thăm gia đình bên ngoại, thăm hỏi họ hàng, láng giềng và bạn bè thân thiết.',
    seasonalNoteVi: 'Khí xuân đầu năm, thuận lợi cho các cuộc gặp gỡ thân tình.',
  },
  {
    id: 'LN-03-01',
    day: 3,
    month: 1,
    name: 'Mùng Ba Tết (Tết Thầy & Lễ Hóa Vàng)',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Tôn vinh truyền thống tôn sư trọng đạo của người Việt đồng thời khép lại kỳ lễ chính để sẵn sàng trở lại nhịp học tập, lao động.',
    traditionalCustomsVi:
      'Thăm hỏi thầy cô giáo, làm lễ hóa vàng tạ năm mới trang nghiêm trong gia đình và sắp xếp kế hoạch công việc đầu xuân.',
    seasonalNoteVi: 'Điểm chuyển tiếp từ không khí nghỉ Tết sang nhịp sinh hoạt thường nhật.',
  },
  {
    id: 'LN-07-01',
    day: 7,
    month: 1,
    name: 'Lễ Khai Hạ (Hạ Cây Nêu)',
    category: 'tet-co-truyen',
    culturalMeaningVi:
      'Nghi thức dân gian đánh dấu việc khép lại hoàn toàn kỳ hội xuân và chính thức bước vào mùa vụ, sản xuất kinh doanh đầu năm.',
    traditionalCustomsVi:
      'Hạ cây nêu ở những nơi còn giữ tục dựng nêu, dọn gọn không gian sinh hoạt và khởi động lịch làm việc.',
    seasonalNoteVi: 'Nông lịch bắt đầu chu kỳ canh tác vụ chiêm xuân.',
  },
  {
    id: 'LN-15-01',
    day: 15,
    month: 1,
    name: 'Tết Thượng Nguyên (Rằm Tháng Giêng)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Ngày trăng tròn đầu tiên trong năm mới, là dịp sinh hoạt văn hóa tâm linh hướng thiện, cầu an hòa và gắn kết cộng đồng làng xã.',
    traditionalCustomsVi:
      'Cúng gia tiên, đi lễ chùa đầu xuân trong sự thanh tịnh, tham gia hội thơ Nguyên Tiêu và các hoạt động thiện nguyện.',
    seasonalNoteVi: 'Trăng tròn đầu năm, thường gắn với tiết Vũ Thủy.',
  },
  {
    id: 'LN-03-03',
    day: 3,
    month: 3,
    name: 'Tết Hàn Thực (Mùng 3 tháng 3)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Ngày lễ mang đậm bản sắc Việt khi người dân làm bánh trôi, bánh chay dâng cúng tổ tiên, thể hiện lòng tri ân cội nguồn và sự thanh đạm.',
    traditionalCustomsVi:
      'Cả gia đình cùng nặn bánh trôi, bánh chay từ bột gạo nếp mới và dâng lên bàn thờ gia tiên.',
    seasonalNoteVi: 'Thường gần với tiết Thanh Minh, thời tiết ấm dần cuối xuân.',
  },
  {
    id: 'LN-10-03',
    day: 10,
    month: 3,
    name: 'Giỗ Tổ Hùng Vương (Mùng 10 tháng 3)',
    category: 'quoc-le',
    culturalMeaningVi:
      'Quốc lễ thiêng liêng của dân tộc Việt Nam, nhắc nhớ đạo lý "Uống nước nhớ nguồn" và tinh thần đại đoàn kết dựng nước, giữ nước.',
    traditionalCustomsVi:
      'Dâng hương tưởng niệm các Vua Hùng tại Đền Hùng (Phú Thọ) và các địa phương, gói bánh chưng bánh giầy tỏ lòng thành kính.',
    seasonalNoteVi: 'Rơi vào cuối mùa xuân, thời điểm chuyển giao Thanh Minh – Cốc Vũ.',
  },
  {
    id: 'LN-15-04',
    day: 15,
    month: 4,
    name: 'Đại Lễ Phật Đản (Rằm tháng Tư)',
    category: 'van-hoa-ton-giao',
    culturalMeaningVi:
      'Ngày kỷ niệm Đức Phật Thích Ca Mâu Ni đản sinh (Vesak), lan tỏa thông điệp từ bi, trí tuệ, bình đẳng và hòa bình.',
    traditionalCustomsVi:
      'Tham dự lễ đài, phóng sinh có trách nhiệm, ăn chay thanh tịnh và thực hành việc thiện ích cho xã hội.',
    seasonalNoteVi: 'Đầu mùa hạ, thường trùng khoảng tiết Lập Hạ – Tiểu Mãn.',
  },
  {
    id: 'LN-05-05',
    day: 5,
    month: 5,
    name: 'Tết Đoan Ngọ (Mùng 5 tháng 5)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Dân gian Việt gọi là "Tết giết sâu bọ", phản ánh tri thức chăm sóc sức khỏe và bảo vệ cây trồng khi chuyển sang nắng nóng cao điểm.',
    traditionalCustomsVi:
      'Dùng cơm rượu nếp, trái cây đầu mùa và bánh gio vào buổi sáng; xông lá thảo mộc và vệ sinh nhà cửa vườn tược.',
    seasonalNoteVi: 'Gần tiết Mang Chủng – Hạ Chí, dương khí và nhiệt độ tăng cao.',
  },
  {
    id: 'LN-15-07',
    day: 15,
    month: 7,
    name: 'Lễ Vu Lan & Tết Trung Nguyên (Rằm tháng Bảy)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Mùa báo hiếu sâu sắc trong văn hóa Việt Nam: tưởng nhớ công ơn cha mẹ, tri ân tổ tiên và mở rộng lòng nhân ái với cộng đồng.',
    traditionalCustomsVi:
      'Nghi thức Bông hồng cài áo, dâng hương tưởng niệm, thăm hỏi cha mẹ và chia sẻ với những hoàn cảnh khó khăn.',
    seasonalNoteVi: 'Đầu thu (khoảng tiết Lập Thu – Xử Thử), thời tiết dịu mát dần.',
  },
  {
    id: 'LN-15-08',
    day: 15,
    month: 8,
    name: 'Tết Trung Thu (Rằm tháng Tám)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Tết Đoàn Viên và ngày hội tuổi thơ dưới ánh trăng thu sáng trong, gắn liền với nền văn minh lúa nước sau kỳ chăm bón mùa màng.',
    traditionalCustomsVi:
      'Phá cỗ trông trăng, rước đèn ông sao, múa lân và thưởng thức bánh trung thu bên gia đình.',
    seasonalNoteVi: 'Khoảng tiết Bạch Lộ – Thu Phân, trời thu quang đãng.',
  },
  {
    id: 'LN-09-09',
    day: 9,
    month: 9,
    name: 'Tết Trùng Cửu (Mùng 9 tháng 9)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Ngày hội mùa thu đề cao tinh thần kính lão, dưỡng sinh và thưởng ngoạn cảnh sắc thiên nhiên trong lành.',
    traditionalCustomsVi:
      'Thăm hỏi người cao tuổi, tản bộ ngắm cảnh cao ráo và thưởng trà hoa cúc.',
    seasonalNoteVi: 'Khoảng tiết Hàn Lộ, khí hậu khô ráo mát mẻ.',
  },
  {
    id: 'LN-10-10',
    day: 10,
    month: 10,
    name: 'Tết Cơm Mới — Thường Tân (Mùng 10 tháng 10)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Lễ mừng vụ lúa mới chín của cư dân nông nghiệp Việt Nam, bày tỏ lòng biết ơn thiên nhiên, đất đai và công sức lao động.',
    traditionalCustomsVi:
      'Nấu cơm gạo nếp mới dâng cúng gia tiên và cùng người thân thưởng thức thành quả mùa gặt.',
    seasonalNoteVi: 'Tiết Lập Đông, sau vụ thu hoạch mùa thu.',
  },
  {
    id: 'LN-15-10',
    day: 15,
    month: 10,
    name: 'Tết Hạ Nguyên (Rằm tháng Mười)',
    category: 'le-truyen-thong',
    culturalMeaningVi:
      'Dịp tổng kết chu kỳ mùa vụ cuối năm trong Tam Nguyên (Thượng – Trung – Hạ Nguyên), tạ ơn trời đất và tổ tiên cho một năm bình an.',
    traditionalCustomsVi:
      'Sửa soạn mâm cơm cúng gia tiên giản dị với sản vật địa phương và chuẩn bị bước vào vụ đông.',
    seasonalNoteVi: 'Đầu mùa đông (gần tiết Tiểu Tuyết).',
  },
]);

export const VN_SOLAR_OBSERVANCES = Object.freeze([
  { date: '01/01', solar: true, name: 'Tết Dương lịch', category: 'quoc-le', noteVi: 'Ngày đầu năm theo lịch Gregory.' },
  { date: '03/02', solar: true, name: 'Ngày thành lập Đảng Cộng sản Việt Nam', category: 'ky-niem', noteVi: 'Kỷ niệm sự kiện lịch sử 03/02/1930.' },
  { date: '27/02', solar: true, name: 'Ngày Thầy thuốc Việt Nam', category: 'ky-niem', noteVi: 'Tri ân đội ngũ y bác sĩ và ngành y tế.' },
  { date: '08/03', solar: true, name: 'Ngày Quốc tế Phụ nữ', category: 'quoc-te', noteVi: 'Tôn vinh đóng góp và quyền bình đẳng của phụ nữ.' },
  { date: '26/03', solar: true, name: 'Ngày thành lập Đoàn TNCS Hồ Chí Minh', category: 'ky-niem', noteVi: 'Ngày truyền thống thanh niên Việt Nam.' },
  { date: '30/04', solar: true, name: 'Ngày Giải phóng miền Nam, thống nhất đất nước', category: 'quoc-le', noteVi: 'Kỷ niệm ngày 30/04/1975 thống nhất non sông.' },
  { date: '01/05', solar: true, name: 'Ngày Quốc tế Lao động', category: 'quoc-le', noteVi: 'Tôn vinh người lao động trên toàn thế giới.' },
  { date: '19/05', solar: true, name: 'Ngày sinh Chủ tịch Hồ Chí Minh', category: 'ky-niem', noteVi: 'Kỷ niệm ngày sinh 19/05/1890.' },
  { date: '01/06', solar: true, name: 'Ngày Quốc tế Thiếu nhi', category: 'quoc-te', noteVi: 'Ngày chăm lo, bảo vệ và vui chơi cho trẻ em.' },
  { date: '28/06', solar: true, name: 'Ngày Gia đình Việt Nam', category: 'van-hoa', noteVi: 'Đề cao giá trị mái ấm, sự gắn kết các thế hệ.' },
  { date: '27/07', solar: true, name: 'Ngày Thương binh – Liệt sĩ', category: 'ky-niem', noteVi: 'Đền ơn đáp nghĩa, tưởng nhớ các anh hùng liệt sĩ.' },
  { date: '19/08', solar: true, name: 'Ngày Cách mạng Tháng Tám thành công', category: 'ky-niem', noteVi: 'Kỷ niệm sự kiện 19/08/1945.' },
  { date: '02/09', solar: true, name: 'Ngày Quốc khánh nước CHXHCN Việt Nam', category: 'quoc-le', noteVi: 'Kỷ niệm Tuyên ngôn Độc lập 02/09/1945.' },
  { date: '10/10', solar: true, name: 'Ngày Giải phóng Thủ đô', category: 'ky-niem', noteVi: 'Kỷ niệm sự kiện lịch sử 10/10/1954 tại Hà Nội.' },
  { date: '20/10', solar: true, name: 'Ngày Phụ nữ Việt Nam', category: 'van-hoa', noteVi: 'Tôn vinh nét đẹp, trí tuệ và đóng góp của phụ nữ Việt Nam.' },
  { date: '20/11', solar: true, name: 'Ngày Nhà giáo Việt Nam', category: 'van-hoa', noteVi: 'Tôn sư trọng đạo, tri ân các thầy cô giáo.' },
  { date: '22/12', solar: true, name: 'Ngày thành lập Quân đội nhân dân Việt Nam', category: 'ky-niem', noteVi: 'Kỷ niệm ngày 22/12/1944.' },
]);

/**
 * 24 Solar Terms ordered strictly by `sovana-geo-time` `SOLAR_TERMS_VI`
 * (`termIndex` 0 = Xuân Phân at ecliptic longitude 0° .. 23 = Kinh Trập at 345°).
 */
export const VN_SOLAR_TERM_NOTES = Object.freeze([
  { termIndex: 0, nameVi: 'Xuân Phân', solarLongitudeDeg: 0, seasonVi: 'Xuân', isMajorTerm: true, phenologyVi: 'Ngày và đêm dài bằng nhau; mùa xuân bước vào độ ôn hòa nhất.', customNoteVi: 'Cân bằng nhịp sinh hoạt, chăm sóc cây trồng vụ xuân.' },
  { termIndex: 1, nameVi: 'Thanh Minh', solarLongitudeDeg: 15, seasonVi: 'Xuân', isMajorTerm: false, phenologyVi: 'Bầu trời quang đãng, mưa xuân dịu nhẹ, cây cối đâm chồi nảy lộc.', customNoteVi: 'Truyền thống tảo mộ gia tiên (Đạp thanh – Tảo mộ) giúp con cháu hướng về cội nguồn và gắn kết họ tộc.' },
  { termIndex: 2, nameVi: 'Cốc Vũ', solarLongitudeDeg: 30, seasonVi: 'Xuân', isMajorTerm: true, phenologyVi: 'Mưa rào đầu mùa tưới mát đồng ruộng, thuận cho lúa và hoa màu phát triển.', customNoteVi: 'Kết thúc mùa xuân, chú trọng giữ ẩm vừa đủ và chống ẩm mốc trong nhà.' },
  { termIndex: 3, nameVi: 'Lập Hạ', solarLongitudeDeg: 45, seasonVi: 'Hạ', isMajorTerm: false, phenologyVi: 'Mùa hạ chính thức bắt đầu, nhiệt độ và cường độ nắng tăng rõ rệt.', customNoteVi: 'Chuyển sang chế độ ăn uống thanh mát, điều hòa giấc ngủ hợp mùa nắng.' },
  { termIndex: 4, nameVi: 'Tiểu Mãn', solarLongitudeDeg: 60, seasonVi: 'Hạ', isMajorTerm: true, phenologyVi: 'Hạt lúa chiêm bắt đầu chắc mẩy, lượng mưa đầu hạ tăng lên.', customNoteVi: 'Theo dõi thời tiết mưa giông đầu mùa và giữ gìn vệ sinh thực phẩm.' },
  { termIndex: 5, nameVi: 'Mang Chủng', solarLongitudeDeg: 75, seasonVi: 'Hạ', isMajorTerm: false, phenologyVi: 'Mùa thu hoạch lúa chiêm và gieo cấy vụ mùa ở đồng bằng Bắc Bộ.', customNoteVi: 'Cao điểm lao động đồng áng, cần bố trí thời gian nghỉ trưa tránh nắng gắt.' },
  { termIndex: 6, nameVi: 'Hạ Chí', solarLongitudeDeg: 90, seasonVi: 'Hạ', isMajorTerm: true, phenologyVi: 'Ban ngày dài nhất trong năm tại Bắc bán cầu; nắng nóng cao điểm.', customNoteVi: 'Dưỡng sinh chú trọng bổ sung nước, thực phẩm thanh nhiệt và tránh kiệt sức giữa trưa.' },
  { termIndex: 7, nameVi: 'Tiểu Thử', solarLongitudeDeg: 105, seasonVi: 'Hạ', isMajorTerm: false, phenologyVi: 'Cái nóng bắt đầu oi bức kèm mưa rào mùa hạ.', customNoteVi: 'Giữ không gian thông thoáng và đề phòng thay đổi nhiệt độ đột ngột.' },
  { termIndex: 8, nameVi: 'Đại Thử', solarLongitudeDeg: 120, seasonVi: 'Hạ', isMajorTerm: true, phenologyVi: 'Thời kỳ nóng ẩm đỉnh điểm trong mùa hạ.', customNoteVi: 'Ưu tiên công việc vào buổi sáng sớm hoặc chiều mát, giữ sức bền thể chất.' },
  { termIndex: 9, nameVi: 'Lập Thu', solarLongitudeDeg: 135, seasonVi: 'Thu', isMajorTerm: false, phenologyVi: 'Chớm sang thu, gió mát bắt đầu xen kẽ vào sáng sớm và ban đêm.', customNoteVi: 'Điều chỉnh nhịp nghỉ ngơi sớm hơn, chăm sóc đường hô hấp khi giao mùa.' },
  { termIndex: 10, nameVi: 'Xử Thử', solarLongitudeDeg: 150, seasonVi: 'Thu', isMajorTerm: true, phenologyVi: 'Nắng gắt mùa hạ dần lui, thời tiết chuyển sang dịu nhẹ.', customNoteVi: 'Sắp xếp công việc dài hơi trong giai đoạn thu hoạch và tựu trường.' },
  { termIndex: 11, nameVi: 'Bạch Lộ', solarLongitudeDeg: 165, seasonVi: 'Thu', isMajorTerm: false, phenologyVi: 'Sương trắng đọng trên lá vào buổi sáng sớm, chênh lệch nhiệt ngày đêm tăng.', customNoteVi: 'Giữ ấm cổ và bàn chân vào ban đêm; mùa cúc và cốm thu.' },
  { termIndex: 12, nameVi: 'Thu Phân', solarLongitudeDeg: 180, seasonVi: 'Thu', isMajorTerm: true, phenologyVi: 'Ngày và đêm dài bằng nhau; bầu trời thu trong trẻo, mát lành.', customNoteVi: 'Thời điểm ôn hòa thuận lợi cho họp mặt gia đình và tổng kết giữa năm.' },
  { termIndex: 13, nameVi: 'Hàn Lộ', solarLongitudeDeg: 195, seasonVi: 'Thu', isMajorTerm: false, phenologyVi: 'Hơi lạnh rõ rệt vào sáng sớm, khí hậu khô hanh hơn.', customNoteVi: 'Chú ý bổ sung ẩm và giữ ấm khi ra ngoài lúc sáng sớm.' },
  { termIndex: 14, nameVi: 'Sương Giáng', solarLongitudeDeg: 210, seasonVi: 'Thu', isMajorTerm: true, phenologyVi: 'Tiết cuối cùng của mùa thu, chuẩn bị bước sang mùa đông.', customNoteVi: 'Hoàn tất các việc ngoài trời trước khi gió lạnh đầu đông tràn về.' },
  { termIndex: 15, nameVi: 'Lập Đông', solarLongitudeDeg: 225, seasonVi: 'Đông', isMajorTerm: false, phenologyVi: 'Mùa đông bắt đầu, gió mùa Đông Bắc xuất hiện thường xuyên hơn tại miền Bắc.', customNoteVi: 'Chuẩn bị trang phục ấm và điều chỉnh khẩu phần ăn giàu năng lượng.' },
  { termIndex: 16, nameVi: 'Tiểu Tuyết', solarLongitudeDeg: 240, seasonVi: 'Đông', isMajorTerm: true, phenologyVi: 'Không khí lạnh ổn định dần, vùng núi cao rét đậm về đêm.', customNoteVi: 'Giữ nếp sinh hoạt ấm áp, hạn chế thức khuya.' },
  { termIndex: 17, nameVi: 'Đại Tuyết', solarLongitudeDeg: 255, seasonVi: 'Đông', isMajorTerm: false, phenologyVi: 'Giai đoạn lạnh sâu giữa đông, sương mù nhiều ở trung du và miền núi.', customNoteVi: 'Chú ý giữ ấm cho người cao tuổi và trẻ nhỏ.' },
  { termIndex: 18, nameVi: 'Đông Chí', solarLongitudeDeg: 270, seasonVi: 'Đông', isMajorTerm: true, phenologyVi: 'Đêm dài nhất trong năm tại Bắc bán cầu; từ mốc này ban ngày bắt đầu dài dần.', customNoteVi: 'Theo cổ tục Á Đông, Đông Chí là mốc dương khí hồi sinh, gia đình quây quần bên bữa cơm ấm.' },
  { termIndex: 19, nameVi: 'Tiểu Hàn', solarLongitudeDeg: 285, seasonVi: 'Đông', isMajorTerm: false, phenologyVi: 'Rét đậm kèm mưa phùn cuối năm.', customNoteVi: 'Sắp xếp tổng kết công việc cuối năm, dọn dẹp nhà cửa đón tháng Chạp.' },
  { termIndex: 20, nameVi: 'Đại Hàn', solarLongitudeDeg: 300, seasonVi: 'Đông', isMajorTerm: true, phenologyVi: 'Tiết cuối cùng của chu kỳ 24 tiết khí, chuyển tiếp sang năm mới.', customNoteVi: 'Chuẩn bị đón Tết Cổ Truyền trong không khí đầm ấm, gọn gàng.' },
  { termIndex: 21, nameVi: 'Lập Xuân', solarLongitudeDeg: 315, seasonVi: 'Xuân', isMajorTerm: false, phenologyVi: 'Khởi đầu chu kỳ bốn mùa mới theo nông lịch và Bát Tự; vạn vật hồi sinh.', customNoteVi: 'Mốc chuyển năm Can Chi trong hệ Tứ Trụ (khác với Giao Thừa Âm lịch), mở đầu kế hoạch năm mới.' },
  { termIndex: 22, nameVi: 'Vũ Thủy', solarLongitudeDeg: 330, seasonVi: 'Xuân', isMajorTerm: true, phenologyVi: 'Mưa phùn xuân mang lại độ ẩm cho đồng ruộng đầu năm.', customNoteVi: 'Thuận lợi cho gieo trồng cây xanh và Tết trồng cây đầu xuân.' },
  { termIndex: 23, nameVi: 'Kinh Trập', solarLongitudeDeg: 345, seasonVi: 'Xuân', isMajorTerm: false, phenologyVi: 'Sấm xuân vang lên, thiên nhiên bừng tỉnh sau mùa đông.', customNoteVi: 'Chăm sóc vườn tược và đẩy mạnh nhịp làm việc mùa xuân.' },
]);

export const VN_TRUC_12_CULTURAL_NOTES = Object.freeze({
  Kiến: 'Trực Kiến mở đầu vòng 12 Trực (tượng trưng sự khởi lập); cổ nhân dùng để bắt đầu kế hoạch, xuất hành, nhưng tránh đào xới lớn nếu nền đất chưa ổn định.',
  Trừ: 'Trực Trừ biểu trưng việc dọn dẹp, loại bỏ tồn đọng cũ để làm mới không gian sống và công việc.',
  Mãn: 'Trực Mãn mang ý nghĩa đầy đặn, sung túc; thường được chọn cho dịp khai trương, nhập kho, họp mặt vui vẻ.',
  Bình: 'Trực Bình biểu trưng sự quân bình, ổn định; phù hợp việc thường nhật, tu sửa nhẹ và thương lượng ôn hòa.',
  Định: 'Trực Định tượng trưng sự an định, chắc chắn; thuận cho ký kết, an vị đồ đạc và định hướng lâu dài.',
  Chấp: 'Trực Chấp nhấn mạnh tính giữ vững và thực thi bài bản; thích hợp công việc kỹ thuật, tu tạo có kế hoạch rõ ràng.',
  Phá: 'Trực Phá (Nguyệt Phá) chủ phá dỡ cấu trúc cũ hỏng; dân gian chỉ dùng cho tháo dỡ, giải phóng mặt bằng, hạn chế khởi sự cần ổn định.',
  Nguy: 'Trực Nguy nhắc nhở sự thận trọng trước rủi ro; phù hợp kiểm tra an toàn, rà soát quy trình thay vì mạo hiểm.',
  Thành: 'Trực Thành mang ý nghĩa thành tựu, hoàn mãn; rất được ưa chuộng cho khai trương, cưới hỏi, ký kết và nhập trạch.',
  Thu: 'Trực Thu biểu trưng thu hoạch, cất giữ và tổng kết; thích hợp thu hồi công nợ, lưu kho và chốt sổ sách.',
  Khai: 'Trực Khai tượng trưng khai thông, mở lối; thuận cho mở hàng, khởi công, giao dịch và gặp gỡ đối tác.',
  Bế: 'Trực Bế chủ thu liễm, khép lại; thích hợp việc nội bộ, bảo dưỡng, tĩnh dưỡng, hạn chế mở rộng quy mô lớn.',
});

export const VN_CULTURAL_CUSTOM_NOTES = Object.freeze([
  {
    id: 'CULT-GIAPONG-TET',
    topic: 'tet-gia-tien',
    title: 'Nếp gia phong & bàn thờ gia tiên trong văn hóa Việt',
    summaryVi:
      'Trong truyền thống Việt Nam (như tinh thần Đất Lề Quê Thói), thờ cúng tổ tiên là biểu hiện của đạo lý uống nước nhớ nguồn, không đặt nặng mâm cao cỗ đầy mà coi trọng sự thành tâm, sạch sẽ và hòa khí giữa các thế hệ.',
    keyPointsVi: [
      'Chuẩn bị lễ vật giản dị theo điều kiện gia đình, ưu tiên hoa tươi, trà nước sạch và món ăn truyền thống.',
      'Dịp lễ Tết là thời điểm kể lại gia phả, truyền thống gia đình để con cháu nhớ nguồn cội.',
      'Giữ lời ăn tiếng nói hòa nhã, tôn trọng ông bà cha mẹ và gắn kết họ hàng.',
    ],
  },
  {
    id: 'CULT-XONG-DAT-KHAI-XUAN',
    topic: 'khai-xuan',
    title: 'Ý nghĩa văn hóa của tục xông đất, khai bút và mở hàng đầu xuân',
    summaryVi:
      'Các phong tục đầu xuân như xông đất, khai bút, khai trương là nghi thức tinh thần giúp tạo khí thế lạc quan, chỉnh chu cho năm mới thay vì xem đó là yếu tố quyết định tuyệt đối vận mệnh.',
    keyPointsVi: [
      'Người đến chúc Tết đầu năm được đón tiếp nồng hậu như lời chúc khởi đầu vui vẻ, chân thành.',
      'Khai bút đầu xuân nhắc nhở tinh thần hiếu học, rèn chữ giữ nết và đặt mục tiêu rõ ràng cho năm mới.',
      'Mở hàng đầu năm đề cao chữ tín, thái độ niềm nở và sự chuẩn bị chu đáo về sản phẩm, dịch vụ.',
    ],
  },
  {
    id: 'CULT-TAO-MO-THANH-MINH',
    topic: 'thanh-minh',
    title: 'Tiết Thanh Minh & nếp tảo mộ cuối xuân',
    summaryVi:
      'Vào tiết Thanh Minh (thường đầu tháng 4 Dương lịch), các gia đình Việt có tục cùng nhau thăm viếng, dọn cỏ, đắp sửa phần mộ tổ tiên, qua đó bồi đắp tình cảm gia tộc qua nhiều thế hệ.',
    keyPointsVi: [
      'Chăm sóc cảnh quan khu mộ sạch sẽ, an toàn và giữ gìn vệ sinh môi trường.',
      'Đưa thế hệ trẻ đi cùng để nhận biết nguồn cội và hiểu lịch sử gia đình.',
      'Thời điểm thực hiện linh hoạt vào những ngày cuối tuần quanh tiết Thanh Minh để thuận tiện cho con cháu.',
    ],
  },
  {
    id: 'CULT-TRACH-NHAT-LANH-MANH',
    topic: 'trach-nhat',
    title: 'Hiểu đúng về xem ngày lành tháng tốt theo tinh thần khoa học & văn hóa',
    summaryVi:
      'Hệ thống 12 Trực, Nhị Thập Bát Tú, Can Chi và Hoàng Đạo là di sản lịch pháp cổ truyền giúp con người sắp xếp nhịp sinh hoạt hài hòa theo mùa tiết; quyết định thành bại vẫn nằm ở sự chuẩn bị thực tế, pháp lý và đồng thuận.',
    keyPointsVi: [
      'Kết hợp tham khảo lịch Âm – Dương và Tiết Khí với dự báo thời tiết thực tế và lịch trình của các thành viên.',
      'Không lấy ngày giờ lịch pháp làm lý do trì hoãn cấp cứu y tế, an toàn lao động hay nghĩa vụ pháp lý.',
      'Tránh mọi hình thức mê tín dị đoan, lo âu cực đoan hoặc các nghi lễ tốn kém không cần thiết.',
    ],
  },
  {
    id: 'CULT-VU-LAN-BAO-HIEU',
    topic: 'vu-lan',
    title: 'Mùa Vu Lan & đạo hiếu trong đời sống hiện đại',
    summaryVi:
      'Rằm tháng Bảy (Vu Lan – Trung Nguyên) kết hợp truyền thống Phật giáo và văn hóa hiếu đạo Việt Nam, nhắc mỗi người quan tâm thiết thực đến sức khỏe, đời sống tinh thần của cha mẹ khi còn hiện tiền.',
    keyPointsVi: [
      'Dành thời gian thăm hỏi, chăm sóc sức khỏe và lắng nghe cha mẹ.',
      'Thực hành sẻ chia, giúp đỡ cộng đồng một cách thiết thực và minh bạch.',
    ],
  },
  {
    id: 'CULT-MUNG-THO-KINH-LAO',
    topic: 'kinh-lao',
    title: 'Nếp kính lão, mừng thọ đầu xuân ở làng quê và đô thị Việt',
    summaryVi:
      'Lễ mừng thọ người cao tuổi vào dịp đầu xuân là nét đẹp nhân văn tôn vinh kinh nghiệm sống, sự dưỡng dục của bậc cao niên và thắt chặt tình làng nghĩa xóm.',
    keyPointsVi: [
      'Tổ chức ấm cúng, vừa sức khỏe của người cao tuổi, tránh phô trương hình thức.',
      'Khuyến khích con cháu ghi chép lại ký ức, lời khuyên sống đẹp của ông bà.',
    ],
  },
]);

export function findLunarFestivals(lunarDay, lunarMonth, monthLengthDays = 30) {
  return VN_LUNAR_FESTIVALS.filter((item) => {
    if (item.month !== lunarMonth) return false;
    if (item.day === lunarDay) return true;
    if (
      item.fallbackDayIfShortMonth !== undefined &&
      monthLengthDays < 30 &&
      lunarDay === item.fallbackDayIfShortMonth
    ) {
      return true;
    }
    return false;
  });
}

export function findSolarObservances(solarDay, solarMonth) {
  const ddmm = `${String(solarDay).padStart(2, '0')}/${String(solarMonth).padStart(2, '0')}`;
  return VN_SOLAR_OBSERVANCES.filter((item) => item.date === ddmm);
}

export function findSolarTermNote(termNameOrIndex) {
  if (typeof termNameOrIndex === 'number') {
    return VN_SOLAR_TERM_NOTES.find((item) => item.termIndex === termNameOrIndex) ?? null;
  }
  const key = String(termNameOrIndex).normalize('NFC').trim().toLowerCase();
  return VN_SOLAR_TERM_NOTES.find((item) => item.nameVi.toLowerCase() === key) ?? null;
}

export function findCulturalNote(idOrTopic) {
  const key = String(idOrTopic).normalize('NFC').trim().toLowerCase();
  return (
    VN_CULTURAL_CUSTOM_NOTES.find(
      (item) => item.id.toLowerCase() === key || item.topic.toLowerCase() === key,
    ) ?? null
  );
}
