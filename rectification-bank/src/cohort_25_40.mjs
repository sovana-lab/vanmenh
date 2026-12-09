/**
 * Cohort 3: 25_40 (minAge: 25, maxAge: 40) — 24 Classical 100% ChartIR-Driven Questions
 * 4 Classical Axes (6 PERSONALITY_SHADOW, 6 KINSHIP_ORIGIN, 6 SOMATIC_APPEARANCE, 6 RETRODICTIVE_EVENTS)
 * 0% shichen_in circadian pseudo-science · 0% static fake likelihoods · 0% Địa Chi leakage
 */

import { AXIS_TO_SOLVER_CATEGORY, buildUniformPlaceholderMatrix } from './helpers.mjs';

function makeQ(axis, promptVi, options, chartPredicates) {
  return {
    axis,
    category: AXIS_TO_SOLVER_CATEGORY[axis],
    promptVi,
    options,
    chartPredicates,
    likelihoodMatrixMicro: buildUniformPlaceholderMatrix(options.map((o) => o.id)),
  };
}

export const COHORT_25_40 = {
  ageCohort: '25_40',
  minAge: 25,
  maxAge: 40,
  prefix: 'RB-2540',
  questions: [
    // ── AXIS 1: PERSONALITY_SHADOW (6 questions) ──
    makeQ(
      'PERSONALITY_SHADOW',
      'Trong giai đoạn 25–40 tuổi, trụ cột đời sống định hình rõ nhất bản sắc trưởng thành của bạn nằm ở mảng nào?',
      [
        { id: 'M25_Q1_A', labelVi: 'Tự chủ hoàn toàn nhịp sống cá nhân, chiều sâu tinh thần và sức khỏe nội tại' },
        { id: 'M25_Q1_B', labelVi: 'Khẳng định vị trí quản lý, chuyên môn sâu và dấu ấn sự nghiệp' },
        { id: 'M25_Q1_C', labelVi: 'Mở rộng kinh doanh, đầu tư tích sản và dịch chuyển kết nối thị trường bên ngoài' },
        { id: 'M25_Q1_D', labelVi: 'Gây dựng hôn nhân bền chặt và ưu tiên thời gian cho tổ ấm nhỏ' },
        { id: 'M25_Q1_NA', labelVi: 'Cân bằng nhiều mảng đồng đều' },
      ],
      {
        M25_Q1_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        M25_Q1_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        M25_Q1_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        M25_Q1_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi điều hành dự án hoặc đối diện quyết định nghề nghiệp quan trọng ở tuổi 25–40, phong cách lõi của bạn thuộc nhóm nào?',
      [
        { id: 'M25_Q2_A', labelVi: 'Đứng mũi chịu sào, thích nắm quyền điều phối tổng thể và xây dựng hệ thống chuẩn mực' },
        { id: 'M25_Q2_B', labelVi: 'Phân tích chiến lược thầm lặng, cân nhắc rủi ro kỹ lưỡng trước khi xuống tay' },
        { id: 'M25_Q2_C', labelVi: 'Quyết đoán tốc chiến, dám đánh đổi để đột phá và dễ chán công việc lặp lại an toàn' },
        { id: 'M25_Q2_D', labelVi: 'Linh hoạt giao tiếp, mở rộng mạng lưới đối ngoại và giải quyết vấn đề bằng thuyết phục' },
        { id: 'M25_Q2_NA', labelVi: 'Thay đổi tùy môi trường làm việc' },
      ],
      {
        M25_Q2_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        M25_Q2_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        M25_Q2_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        M25_Q2_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Trong những bước ngoặt đổi việc hoặc thăng chức từ 25 đến 40 tuổi, động lực chính dẫn đến thay đổi thường là gì?',
      [
        { id: 'M25_Q3_A', labelVi: 'Chủ động lập kế hoạch từ trước và tự xoay chuyển theo nguyên tắc cá nhân' },
        { id: 'M25_Q3_B', labelVi: 'Nương theo lời mời của sếp cũ, đối tác bên ngoài hoặc bối cảnh thị trường chuyển dịch' },
        { id: 'M25_Q3_NA', labelVi: 'Cả hai yếu tố ngang nhau' },
      ],
      {
        M25_Q3_A: { op: 'menh_vo_chinh_dieu', expected: false },
        M25_Q3_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi công việc gặp khủng hoảng hoặc bị chèn ép công sở ở tuổi 25–40, phản xạ tâm lý (điểm yếu) nào dễ xuất hiện nhất?',
      [
        { id: 'M25_Q4_A', labelVi: 'Ôm việc tự gánh một mình, hay nghi ngại nội bộ và dễ kiệt sức vì suy nghĩ quá nhiều' },
        { id: 'M25_Q4_B', labelVi: 'Phản ứng cứng rắn trực diện, sẵn sàng đối đầu hoặc nghỉ việc dứt khoát khi bị chạm tự ái' },
        { id: 'M25_Q4_C', labelVi: 'Giữ bình tĩnh dàn xếp mềm dẻo, ít để căng thẳng kéo dài ảnh hưởng giấc ngủ' },
        { id: 'M25_Q4_NA', labelVi: 'Không có phản xạ cố định' },
      ],
      {
        M25_Q4_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Địa Không', 'Địa Kiếp', 'Đà La'] },
          ],
        },
        M25_Q4_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Hỏa Tinh', 'Linh Tinh'] },
          ],
        },
        M25_Q4_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Về đời sống tinh thần và cách giải tỏa căng thẳng ở tuổi 25–40, mô tả nào phản ánh đúng nội tâm bạn nhất?',
      [
        { id: 'M25_Q5_A', labelVi: 'Trọng sự ổn định, tìm bình an qua tổ ấm vững vàng và chuẩn mực đạo đức rõ ràng' },
        { id: 'M25_Q5_B', labelVi: 'Sống nội tâm sâu sắc, cần không gian yên tĩnh đọc sách – thiền – chiêm nghiệm mới hồi phục' },
        { id: 'M25_Q5_C', labelVi: 'Đầu óc hiếm khi ngừng tính toán mục tiêu mới, càng bận rộn chinh phục càng thấy có năng lượng' },
        { id: 'M25_Q5_D', labelVi: 'Cần giao lưu đối thoại, du lịch trải nghiệm hoặc theo đuổi đam mê nghệ thuật – ẩm thực' },
        { id: 'M25_Q5_NA', labelVi: 'Không nghiêng rõ về một kiểu nào' },
      ],
      {
        M25_Q5_A: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        M25_Q5_B: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thái Dương', 'Thái Âm', 'Thiên Cơ', 'Thiên Đồng'] },
        M25_Q5_C: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        M25_Q5_D: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tham Lang', 'Cự Môn', 'Văn Xương', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Nhìn lại chặng đường từ 25 tuổi đến nay, đặc điểm bản lĩnh cá nhân nào người thân nhận xét đúng về bạn nhất?',
      [
        { id: 'M25_Q6_A', labelVi: 'Từng có giai đoạn chững lại hoặc phải tự phá bỏ khuôn mẫu cũ trước khi tìm ra con đường thật sự' },
        { id: 'M25_Q6_B', labelVi: 'Cương trực, tiêu chuẩn cao, tự chủ mạnh và không thích nhờ vả hay lệ thuộc người khác' },
        { id: 'M25_Q6_C', labelVi: 'Ôn tồn mềm dẻo, biết lùi một bước để giữ hòa khí dài lâu' },
        { id: 'M25_Q6_NA', labelVi: 'Không rõ' },
      ],
      {
        M25_Q6_A: {
          op: 'or',
          args: [
            { op: 'palace_has_tuan_triet', palace: 'Mệnh' },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
          ],
        },
        M25_Q6_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Vũ Khúc', 'Thất Sát', 'Kình Dương'] },
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền', 'Hóa Khoa'] },
          ],
        },
        M25_Q6_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 2: KINSHIP_ORIGIN (6 questions) ──
    makeQ(
      'KINSHIP_ORIGIN',
      'Trong hàng anh chị em ruột ở tuổi trưởng thành 25–40, vai trò thực tế của bạn khi lo việc chung gia đình là gì?',
      [
        { id: 'M25_Q7_A', labelVi: 'Là con một hoặc người tự lo toàn bộ trách nhiệm phụng dưỡng cha mẹ một cách độc lập' },
        { id: 'M25_Q7_B', labelVi: 'Anh chị em sống độc lập rạch ròi tài chính, ít làm ăn hoặc sinh hoạt chung' },
        { id: 'M25_Q7_C', labelVi: 'Là người đứng ra quyết định chính trong mọi việc đại sự và tài sản chung của gia đình' },
        { id: 'M25_Q7_D', labelVi: 'Anh chị em gắn bó hỗ trợ lẫn nhau, từng hùn vốn hoặc đỡ đần việc nhà cho nhau' },
        { id: 'M25_Q7_NA', labelVi: 'Không rõ / Trường hợp đặc thù khác' },
      ],
      {
        M25_Q7_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        M25_Q7_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        M25_Q7_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        M25_Q7_D: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [3] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Thực tế đời sống hôn nhân và thời điểm lập gia đình của bạn trong giai đoạn 25–40 tuổi khớp với mẫu nào nhất?',
      [
        { id: 'M25_Q8_A', labelVi: 'Kết hôn muộn sau tuổi 29, hoặc từng có thử thách/biến động lớn trong quan hệ tình cảm' },
        { id: 'M25_Q8_B', labelVi: 'Lập gia đình khá thuận lợi, bạn đời hỗ trợ tốt công việc và kinh tế gia đình' },
        { id: 'M25_Q8_C', labelVi: 'Độc thân chủ động hoặc diễn tiến bình hòa không nổi trội hai cực trên' },
        { id: 'M25_Q8_NA', labelVi: 'Không muốn cung cấp / Không rõ' },
      ],
      {
        M25_Q8_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Cô Thần'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
        M25_Q8_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Tướng', 'Tả Phụ'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        M25_Q8_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Trong giai đoạn lập nghiệp và xây dựng gia đình (25–40 tuổi), mối quan hệ thực tế giữa bạn với cha mẹ thuộc mẫu nào?',
      [
        { id: 'M25_Q9_A', labelVi: 'Cha mẹ khỏe mạnh, thường xuyên nâng đỡ tinh thần hoặc hỗ trợ nguồn lực khi bạn lập nghiệp' },
        { id: 'M25_Q9_B', labelVi: 'Khác biệt quan điểm rõ với cha mẹ, sống xa cách sớm hoặc sớm phải gánh lo sức khỏe cho song thân' },
        { id: 'M25_Q9_C', labelVi: 'Quan hệ với cha mẹ bình hòa, tôn trọng độc lập và thăm hỏi đều đặn' },
        { id: 'M25_Q9_NA', labelVi: 'Không rõ / Không tiện chia sẻ' },
      ],
      {
        M25_Q9_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thái Dương', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        M25_Q9_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phụ Mẫu' },
          ],
        },
        M25_Q9_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Về chuyện con cái (hoặc kế hoạch sinh con) trong độ tuổi 25–40, thực tế gia đình bạn giống tình huống nào nhất?',
      [
        { id: 'M25_Q10_A', labelVi: 'Đã có từ hai con trở lên khá thuận lợi, gia đình rộn ràng' },
        { id: 'M25_Q10_B', labelVi: 'Có một con nhỏ và dành nhiều tâm sức đầu tư giáo dục bài bản' },
        { id: 'M25_Q10_C', labelVi: 'Chủ động sinh con muộn sau tuổi 30 hoặc từng cần hỗ trợ y tế mới có tin vui' },
        { id: 'M25_Q10_D', labelVi: 'Chưa có con trong giai đoạn này để tập trung sự nghiệp và tích lũy' },
        { id: 'M25_Q10_NA', labelVi: 'Không áp dụng / Chưa muốn chia sẻ' },
      ],
      {
        M25_Q10_A: { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thiên Đồng', 'Thái Âm', 'Thiên Phủ', 'Thái Dương'] },
        M25_Q10_B: { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Tử Vi', 'Thiên Tướng', 'Văn Xương', 'Thiên Lương'] },
        M25_Q10_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Vũ Khúc', 'Thất Sát', 'Cô Thần'] },
            { op: 'palace_has_tuan_triet', palace: 'Tử Tức' },
          ],
        },
        M25_Q10_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Tử Tức', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Trong môi trường công việc tuổi 25–40, trải nghiệm hợp tác với đồng nghiệp và đối tác của bạn thường gặp mẫu nào?',
      [
        { id: 'M25_Q11_A', labelVi: 'Có cộng sự hoặc cấp dưới trung thành gắn bó nhiều năm hỗ trợ vận hành rất tốt' },
        { id: 'M25_Q11_B', labelVi: 'Từng một lần hao tổn tiền bạc hoặc công sức do đối tác, bạn bè thất hứa' },
        { id: 'M25_Q11_C', labelVi: 'Làm việc độc lập theo chuẩn hợp đồng rõ ràng, ít vướng ân oán công sở' },
        { id: 'M25_Q11_NA', labelVi: 'Chưa có trải nghiệm nổi bật nào' },
      ],
      {
        M25_Q11_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        M25_Q11_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Địa Kiếp', 'Kình Dương', 'Cự Môn'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Kỵ'] },
          ],
        },
        M25_Q11_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Nền tảng gia đình gốc (nghề nghiệp và nếp sống của cha mẹ) ảnh hưởng tới giai đoạn trưởng thành của bạn theo kiểu nào?',
      [
        { id: 'M25_Q12_A', labelVi: 'Cha mẹ kinh doanh tự do, bươn chải mạnh hoặc gia cảnh từng biến động lớn' },
        { id: 'M25_Q12_B', labelVi: 'Cha mẹ làm công chức, giáo dục, y tế hoặc nếp nhà quy củ nhiều năm' },
        { id: 'M25_Q12_C', labelVi: 'Cha mẹ nghiêm khắc, trọng nguyên tắc tài chính – kỹ thuật và đòi hỏi tự lập cao' },
        { id: 'M25_Q12_D', labelVi: 'Gia đình thiên về tình cảm nhẹ nhàng, ít áp đặt định hướng nghề nghiệp của con' },
        { id: 'M25_Q12_NA', labelVi: 'Không rõ' },
      ],
      {
        M25_Q12_A: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Thiên Mã'] },
        M25_Q12_B: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thiên Tướng', 'Văn Xương'] },
        M25_Q12_C: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Vũ Khúc', 'Thái Dương', 'Cự Môn', 'Liêm Trinh'] },
        M25_Q12_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thái Âm', 'Thiên Đồng', 'Tử Vi', 'Thiên Cơ'] },
      },
    ),

    // ── AXIS 3: SOMATIC_APPEARANCE (6 questions) ──
    makeQ(
      'SOMATIC_APPEARANCE',
      'Nếu từng gặp chấn thương thể thao, tiểu phẫu hoặc đau mỏi cơ xương khớp lặp lại, phía nào trên cơ thể dễ bị hơn?',
      [
        { id: 'M25_Q13_A', labelVi: 'Nghiêng rõ hơn về nửa người bên trái hoặc vùng đầu mặt' },
        { id: 'M25_Q13_B', labelVi: 'Nghiêng rõ hơn về nửa người bên phải' },
        { id: 'M25_Q13_NA', labelVi: 'Cân bằng hai bên / Chưa từng có tiểu phẫu hay chấn thương rõ' },
      ],
      {
        M25_Q13_A: { op: 'menh_branch_parity', parity: 0 },
        M25_Q13_B: { op: 'menh_branch_parity', parity: 1 },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Trong các đợt khám sức khỏe tổng quát định kỳ gần đây, chỉ số nào bác sĩ từng lưu ý bạn theo dõi nhất?',
      [
        { id: 'M25_Q14_A', labelVi: 'Mỡ máu, men gan, đường huyết hoặc cân nặng chuyển hóa' },
        { id: 'M25_Q14_B', labelVi: 'Dạ dày, trào ngược thực quản hoặc đại tràng kích thích' },
        { id: 'M25_Q14_C', labelVi: 'Thoái hóa đốt sống cổ, thắt lưng hoặc hô hấp – xoang mũi' },
        { id: 'M25_Q14_D', labelVi: 'Huyết áp dao động, thị lực mắt, rối loạn giấc ngủ hoặc tuyến giáp' },
        { id: 'M25_Q14_NA', labelVi: 'Các chỉ số tổng quát đều trong ngưỡng chuẩn' },
      ],
      {
        M25_Q14_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tham Lang', 'Thiên Đồng', 'Liêm Trinh', 'Lộc Tồn'] },
        M25_Q14_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Cự Môn', 'Thiên Lương'] },
        M25_Q14_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Thiên Cơ', 'Kình Dương'] },
        M25_Q14_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Thái Âm', 'Phá Quân', 'Hỏa Tinh'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Về tạng người, khung xương và thần thái bề ngoài của bạn ở độ tuổi 25–40, nhận xét nào khớp nhất?',
      [
        { id: 'M25_Q15_A', labelVi: 'Dáng người đẫy đà vững chãi, gương mặt vuông đầy, tạo cảm giác đáng tin cậy' },
        { id: 'M25_Q15_B', labelVi: 'Tạng người thon gọn hoặc cao mảnh, nét mặt thanh dài, cử chỉ nhanh nhẹn' },
        { id: 'M25_Q15_C', labelVi: 'Nét mặt tròn hiền hòa, da sáng mềm và dễ tăng cân khi làm văn phòng ít vận động' },
        { id: 'M25_Q15_D', labelVi: 'Khung mặt góc cạnh sắc nét, ánh nhìn trực diện mạnh mẽ, giọng nói dứt khoát' },
        { id: 'M25_Q15_NA', labelVi: 'Thể hình trung bình, không thuộc riêng mẫu nào' },
      ],
      {
        M25_Q15_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Vũ Khúc'] },
        M25_Q15_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thiên Lương', 'Thái Dương', 'Thất Sát'] },
        M25_Q15_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng', 'Tham Lang'] },
        M25_Q15_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Liêm Trinh', 'Phá Quân', 'Cự Môn'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Khi làm việc quá tải nhiều tuần liền ở tuổi 25–40, cơ địa nhiệt – hàn của bạn phát tín hiệu cảnh báo nào rõ hơn?',
      [
        { id: 'M25_Q16_A', labelVi: 'Cơ địa thiên nhiệt: dễ bốc hỏa nóng mặt, khô mắt, nhiệt miệng hoặc hồi hộp tim đập nhanh' },
        { id: 'M25_Q16_B', labelVi: 'Cơ địa thiên hàn: bàn chân dễ lạnh, mỏi thắt lưng, nhạy gió điều hòa và nặng nề khi trời ẩm' },
        { id: 'M25_Q16_C', labelVi: 'Cơ địa trung tính, ít phản ứng nóng – lạnh rõ rệt' },
        { id: 'M25_Q16_NA', labelVi: 'Không rõ' },
      ],
      {
        M25_Q16_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Dương', 'Hỏa Tinh'] },
          ],
        },
        M25_Q16_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Âm', 'Thiên Đồng', 'Cự Môn', 'Đà La'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng'] },
          ],
        },
        M25_Q16_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Nhìn lại tiền sử y tế từ trước tới nay, kiểu sự cố sức khỏe nào bạn dễ gặp hơn?',
      [
        { id: 'M25_Q17_A', labelVi: 'Từng có tiểu phẫu, phẫu thuật nhỏ, chấn thương xương khớp hoặc vết sẹo đáng nhớ' },
        { id: 'M25_Q17_B', labelVi: 'Ít gặp sự cố cấp tính nhưng có bệnh cơ địa âm ỉ kéo dài cần điều chỉnh lối sống lâu dài' },
        { id: 'M25_Q17_C', labelVi: 'Sức khỏe ổn định, hiếm khi phải can thiệp y tế lớn' },
        { id: 'M25_Q17_NA', labelVi: 'Không rõ' },
      ],
      {
        M25_Q17_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Kình Dương', 'Hỏa Tinh', 'Địa Kiếp', 'Thiên Hình', 'Thất Sát'] },
        M25_Q17_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Tật Ách', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Đà La', 'Linh Tinh', 'Địa Không'] },
            { op: 'palace_has_tuan_triet', palace: 'Tật Ách' },
          ],
        },
        M25_Q17_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Khi gặp gỡ đối tác hoặc khách hàng lần đầu, ấn tượng phong thái bề ngoài bạn thường tạo ra là gì?',
      [
        { id: 'M25_Q18_A', labelVi: 'Lịch thiệp, dễ tạo thiện cảm, diện mạo trẻ hơn tuổi hoặc có nét duyên giao tiếp' },
        { id: 'M25_Q18_B', labelVi: 'Sắc sảo, nghiêm nghị, tạo cảm giác uy lực hoặc khó đoán ngay từ đầu' },
        { id: 'M25_Q18_C', labelVi: 'Điềm đạm trung tính, không quá mềm mỏng cũng không quá gai góc' },
        { id: 'M25_Q18_NA', labelVi: 'Không rõ nhận xét của người ngoài' },
      ],
      {
        M25_Q18_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Văn Xương', 'Văn Khúc', 'Hồng Loan', 'Đào Hoa', 'Thiên Hỷ'] },
        M25_Q18_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Đà La', 'Thiên Hình', 'Thất Sát', 'Phá Quân', 'Cô Thần'] },
        M25_Q18_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 4: RETRODICTIVE_EVENTS (6 questions) ──
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhìn lại chặng lập nghiệp từ 25 tuổi trở đi, quỹ đạo dịch chuyển địa bàn làm việc và chuyên môn chính của bạn diễn ra thế nào?',
      [
        { id: 'M25_Q19_A', labelVi: 'Đi sâu một chuyên môn cốt lõi với bước ngoặt thăng tiến rõ theo từng mốc năm' },
        { id: 'M25_Q19_B', labelVi: 'Bám trụ ổn định một vùng đất và công việc lâu dài, rất ít khi đổi chỗ ở' },
        { id: 'M25_Q19_C', labelVi: 'Từng chuyển vùng lập nghiệp từ 30 km trở lên hoặc công tác di chuyển liên tục' },
        { id: 'M25_Q19_NA', labelVi: 'Quỹ đạo khác / Không rõ' },
      ],
      {
        M25_Q19_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        M25_Q19_B: { op: 'menh_branch_group', group: 'TU_MO' },
        M25_Q19_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhịp ổn định sự nghiệp và tốc độ bứt phá thu nhập của bạn từ tuổi 22 đến hiện tại giống kiểu nào?',
      [
        { id: 'M25_Q20_A', labelVi: 'Sớm thích nghi thị trường, kiếm tiền và tự lập khá nhanh ngay giai đoạn đầu ra trường' },
        { id: 'M25_Q20_B', labelVi: 'Tăng trưởng đều đặn theo kinh nghiệm chuyên môn, năm sau vững hơn năm trước' },
        { id: 'M25_Q20_C', labelVi: 'Rất rõ ràng bài bản, sớm tạo dấu ấn ở vị trí quản trị hoặc chuyên môn kỹ thuật' },
        { id: 'M25_Q20_D', labelVi: 'Giai đoạn 22–26 tuổi còn trắc trở thử sai, chỉ bứt tốc mạnh mẽ từ ngưỡng 27–30 tuổi trở đi' },
        { id: 'M25_Q20_NA', labelVi: 'Diễn tiến bình đều không rõ mốc phân hóa' },
      ],
      {
        M25_Q20_A: { op: 'cuc_in', cucNumbers: [2] },
        M25_Q20_B: { op: 'cuc_in', cucNumbers: [3] },
        M25_Q20_C: { op: 'cuc_in', cucNumbers: [4] },
        M25_Q20_D: { op: 'cuc_in', cucNumbers: [5, 6] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Trong lộ trình công việc từ 25 đến 40 tuổi, vị trí thực tế mang lại dấu ấn lớn nhất cho bạn thuộc nhóm nào?',
      [
        { id: 'M25_Q21_A', labelVi: 'Quản lý đội ngũ, điều hành vận hành cơ quan hoặc đảm nhận chức danh quản trị chính thức' },
        { id: 'M25_Q21_B', labelVi: 'Chuyên gia kỹ thuật, nghiên cứu hoạch định, giáo dục – y tế hoặc tài chính kế toán sâu' },
        { id: 'M25_Q21_C', labelVi: 'Mở hướng kinh doanh mới, tái cấu trúc dự án hoặc từng rẽ ngoặt mạnh sang lĩnh vực khác' },
        { id: 'M25_Q21_D', labelVi: 'Truyền thông, đàm phán thương mại, tư vấn pháp lý hoặc dịch vụ sáng tạo – văn hóa' },
        { id: 'M25_Q21_NA', labelVi: 'Công việc ổn định bình đều chưa phân tách rõ nhóm nào' },
      ],
      {
        M25_Q21_A: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        M25_Q21_B: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        M25_Q21_C: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        M25_Q21_D: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Cơ cấu thu nhập chính của bạn trong giai đoạn 25–40 tuổi chủ yếu dựa vào mô hình nào?',
      [
        { id: 'M25_Q22_A', labelVi: 'Lương chuyên môn quản lý, phụ cấp chức vụ hoặc công chức ổn định' },
        { id: 'M25_Q22_B', labelVi: 'Hoa hồng kinh doanh, tự mở doanh nghiệp hoặc thương mại tự do' },
        { id: 'M25_Q22_C', labelVi: 'Tư vấn chuyên gia, giảng dạy, bản quyền tri thức hoặc thiết kế sáng tạo' },
        { id: 'M25_Q22_D', labelVi: 'Kết hợp lương chính với đầu tư tài sản, bất động sản hoặc chứng khoán' },
        { id: 'M25_Q22_NA', labelVi: 'Thu nhập đa dạng thay đổi liên tục' },
      ],
      {
        M25_Q22_A: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        M25_Q22_B: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Vũ Khúc', 'Tham Lang', 'Thất Sát', 'Phá Quân'] },
        M25_Q22_C: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Cơ', 'Cự Môn', 'Văn Xương', 'Văn Khúc'] },
        M25_Q22_D: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thái Âm', 'Thái Dương', 'Lộc Tồn', 'Thiên Mã'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Trong chặng sự nghiệp 25–40 tuổi, tần suất đi công tác xa hoặc giao dịch đối ngoại ngoài tỉnh/quốc tế của bạn thế nào?',
      [
        { id: 'M25_Q23_A', labelVi: 'Thường xuyên đi công tác xa, mở rộng khách hàng ngoài địa phương hoặc làm việc xuyên quốc gia' },
        { id: 'M25_Q23_B', labelVi: 'Chủ yếu làm việc ổn định tại một văn phòng/địa phương cố định, rất ít đi công tác xa' },
        { id: 'M25_Q23_C', labelVi: 'Khi đi xa hoặc giao dịch bên ngoài hay phải tự xoay xở mạnh và đối diện cạnh tranh gắt' },
        { id: 'M25_Q23_NA', labelVi: 'Mức độ trung bình tùy từng năm' },
      ],
      {
        M25_Q23_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thiên Cơ', 'Tham Lang'] },
            { op: 'palace_has_sihua', palace: 'Thiên Di', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        M25_Q23_B: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'] },
        M25_Q23_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thất Sát', 'Phá Quân', 'Cự Môn', 'Kình Dương'] },
            { op: 'palace_has_sihua', palace: 'Thiên Di', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Cột mốc sở hữu căn nhà, mảnh đất hoặc tài sản giá trị lớn đầu tiên đứng tên bạn gắn với tình huống nào?',
      [
        { id: 'M25_Q24_A', labelVi: 'Tự tích lũy mua tài sản đầu tiên trước tuổi 30 hoặc sau một thương vụ đột phá' },
        { id: 'M25_Q24_B', labelVi: 'Được gia đình hai bên hỗ trợ một phần vốn gốc hoặc kế thừa đất nền tảng' },
        { id: 'M25_Q24_C', labelVi: 'Tự vay ngân hàng trả góp từng bước sau tuổi 30 mới ổn định nơi an cư' },
        { id: 'M25_Q24_D', labelVi: 'Chưa đứng tên bất động sản riêng hoặc ưu tiên thuê nhà linh hoạt để dồn vốn đầu tư' },
        { id: 'M25_Q24_NA', labelVi: 'Không rõ / Tình huống khác' },
      ],
      {
        M25_Q24_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Vũ Khúc', 'Thái Âm', 'Lộc Tồn'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
          ],
        },
        M25_Q24_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Khoa'] },
          ],
        },
        M25_Q24_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Đồng', 'Thiên Cơ', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Quyền'] },
          ],
        },
        M25_Q24_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
      },
    ),
  ],
};
