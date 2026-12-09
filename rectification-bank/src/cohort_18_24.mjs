/**
 * Cohort 2: 18_24 (minAge: 18, maxAge: 24) — 24 Classical 100% ChartIR-Driven Questions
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

export const COHORT_18_24 = {
  ageCohort: '18_24',
  minAge: 18,
  maxAge: 24,
  prefix: 'RB-1824',
  questions: [
    // ── AXIS 1: PERSONALITY_SHADOW (6 questions) ──
    makeQ(
      'PERSONALITY_SHADOW',
      'Trong giai đoạn 18–24 tuổi hiện nay, trọng tâm thực tế chiếm nhiều tâm trí và ngân sách nhất của bạn nằm ở trục nào?',
      [
        { id: 'Y18_Q1_A', labelVi: 'Khẳng định bản sắc cá nhân, chiều sâu tư duy và tự do tinh thần' },
        { id: 'Y18_Q1_B', labelVi: 'Tích lũy kinh nghiệm thực tập, chứng chỉ nghề nghiệp và vị thế học tập' },
        { id: 'Y18_Q1_C', labelVi: 'Mở rộng trải nghiệm xa nhà, du học/chuyển vùng và kiếm thu nhập độc lập sớm' },
        { id: 'Y18_Q1_D', labelVi: 'Gắn bó với một mối quan hệ tình cảm nghiêm túc hướng tới tương lai chung' },
        { id: 'Y18_Q1_NA', labelVi: 'Cân bằng đều các mặt / Chưa rõ trọng tâm' },
      ],
      {
        Y18_Q1_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        Y18_Q1_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        Y18_Q1_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        Y18_Q1_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi tham gia dự án nhóm ở đại học hoặc kỳ thực tập đầu tiên, vai trò thực tế bạn thường đảm nhận là gì?',
      [
        { id: 'Y18_Q2_A', labelVi: 'Làm trưởng nhóm điều phối tiến độ, định hướng khung chung và đại diện bảo vệ' },
        { id: 'Y18_Q2_B', labelVi: 'Phụ trách phân tích chuyên sâu, viết tài liệu kỹ thuật hoặc lập kế hoạch hậu cần' },
        { id: 'Y18_Q2_C', labelVi: 'Trực tiếp xông pha xử lý khâu khó nhất, làm việc tốc độ cao dưới áp lực hạn chót' },
        { id: 'Y18_Q2_D', labelVi: 'Phụ trách thuyết trình, đối ngoại, sáng tạo ý tưởng hoặc phản biện góc nhìn mới' },
        { id: 'Y18_Q2_NA', labelVi: 'Đảm nhận linh hoạt nhiều vai trò khác nhau' },
      ],
      {
        Y18_Q2_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        Y18_Q2_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        Y18_Q2_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        Y18_Q2_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi chọn ngành học hoặc định hướng nghề nghiệp đầu tiên sau tuổi 18, cơ chế ra quyết định thực tế của bạn giống mẫu nào?',
      [
        { id: 'Y18_Q3_A', labelVi: 'Tự mình quyết định dứt khoát theo nguyên tắc lõi dù gia đình hay bạn bè góp ý hướng khác' },
        { id: 'Y18_Q3_B', labelVi: 'Chịu ảnh hưởng mạnh từ môi trường xung quanh, gợi ý của thầy cô hoặc xu hướng tập thể' },
        { id: 'Y18_Q3_NA', labelVi: 'Kết hợp cả hai / Không nghiêng hẳn bên nào' },
      ],
      {
        Y18_Q3_A: { op: 'menh_vo_chinh_dieu', expected: false },
        Y18_Q3_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Dưới áp lực thi cử, thất bại hoặc xung đột cá nhân ở tuổi 18–24, điểm yếu tâm lý nào của bản thân khiến bạn tốn sức nhất?',
      [
        { id: 'Y18_Q4_A', labelVi: 'Tự tạo áp lực cầu toàn quá mức, dễ đa nghi hoặc rơi vào vòng xoáy suy nghĩ tiêu cực kéo dài' },
        { id: 'Y18_Q4_B', labelVi: 'Tính tự tôn và hiếu thắng cao, dễ nóng nảy cắt đứt quan hệ hoặc quyết định vội vàng' },
        { id: 'Y18_Q4_C', labelVi: 'Tương đối ôn hòa, biết tự trấn an và hiếm khi để cảm xúc cực đoan kéo dài' },
        { id: 'Y18_Q4_NA', labelVi: 'Không rõ / Biến đổi tùy hoàn cảnh' },
      ],
      {
        Y18_Q4_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Địa Không', 'Địa Kiếp', 'Đà La'] },
          ],
        },
        Y18_Q4_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Hỏa Tinh', 'Linh Tinh'] },
          ],
        },
        Y18_Q4_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi mệt mỏi tinh thần hoặc cần nạp lại năng lượng sau đợt chạy dự án căng, bạn thường tìm về trạng thái nào?',
      [
        { id: 'Y18_Q5_A', labelVi: 'Sắp xếp lại kế hoạch trật tự, tìm sự an tâm qua gia đình và nề nếp ổn định' },
        { id: 'Y18_Q5_B', labelVi: 'Rút vào không gian riêng tư đọc sách, nghe nhạc, chiêm nghiệm nội tâm một mình' },
        { id: 'Y18_Q5_C', labelVi: 'Lao vào rèn luyện thể lực, đi xa hoặc đặt ngay mục tiêu thử thách mới để quên mệt mỏi' },
        { id: 'Y18_Q5_D', labelVi: 'Gặp gỡ bạn bè trò chuyện, trải nghiệm ẩm thực – giải trí hoặc thay đổi không khí liên tục' },
        { id: 'Y18_Q5_NA', labelVi: 'Không có thói quen cố định' },
      ],
      {
        Y18_Q5_A: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        Y18_Q5_B: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thái Dương', 'Thái Âm', 'Thiên Cơ', 'Thiên Đồng'] },
        Y18_Q5_C: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        Y18_Q5_D: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tham Lang', 'Cự Môn', 'Văn Xương', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Nhìn thẳng vào cá tính thật của mình ở tuổi đôi mươi, câu nhận xét nào mô tả sát nhất con người bạn?',
      [
        { id: 'Y18_Q6_A', labelVi: 'Ưa đột phá khác biệt, từng trải qua giai đoạn hoang mang định hướng hoặc tự đập bỏ lộ trình cũ' },
        { id: 'Y18_Q6_B', labelVi: 'Rất thực tế, tham vọng rõ ràng, có kỷ luật thép và khó chấp nhận vị thế lép vế' },
        { id: 'Y18_Q6_C', labelVi: 'Dĩ hòa vi quý, ưu tiên sự yên ổn và khéo léo dung hòa nhiều phía' },
        { id: 'Y18_Q6_NA', labelVi: 'Không nghiêng rõ về kiểu nào' },
      ],
      {
        Y18_Q6_A: {
          op: 'or',
          args: [
            { op: 'palace_has_tuan_triet', palace: 'Mệnh' },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
          ],
        },
        Y18_Q6_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Vũ Khúc', 'Thất Sát', 'Kình Dương'] },
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền', 'Hóa Khoa'] },
          ],
        },
        Y18_Q6_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 2: KINSHIP_ORIGIN (6 questions) ──
    makeQ(
      'KINSHIP_ORIGIN',
      'Vị thế tự lập và sự gắn kết của bạn trong hàng anh chị em ruột hiện nay khớp với mẫu nào?',
      [
        { id: 'Y18_Q7_A', labelVi: 'Là con một hoặc người tự chủ tài chính – sinh hoạt sớm nhất trong anh chị em' },
        { id: 'Y18_Q7_B', labelVi: 'Anh chị em cách tuổi xa hoặc mỗi người theo một hướng hoàn toàn tách biệt' },
        { id: 'Y18_Q7_C', labelVi: 'Bạn thường là người đứng ra quyết định hoặc gánh vác việc chung cho anh chị em' },
        { id: 'Y18_Q7_D', labelVi: 'Anh chị em gần tuổi, từng hỗ trợ chỗ ở hoặc giới thiệu cơ hội học – làm cho nhau' },
        { id: 'Y18_Q7_NA', labelVi: 'Không rõ / Không khớp đặc thù nào' },
      ],
      {
        Y18_Q7_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        Y18_Q7_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        Y18_Q7_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        Y18_Q7_D: {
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
      'Tính cách và cách định hướng cuộc sống của cha mẹ đối với bạn từ nhỏ đến tuổi trưởng thành giống kiểu nào?',
      [
        { id: 'Y18_Q8_A', labelVi: 'Cha mẹ năng động, tự lập bươn chải mạnh hoặc công việc gia đình có nhiều biến chuyển' },
        { id: 'Y18_Q8_B', labelVi: 'Cha mẹ làm công chức, giáo dục, y tế hoặc giữ gia phong chuẩn mực ổn định' },
        { id: 'Y18_Q8_C', labelVi: 'Cha mẹ thẳng tính, đặt kỳ vọng cao về thành tích và có uy quyền rõ trong nhà' },
        { id: 'Y18_Q8_D', labelVi: 'Cha mẹ nhẹ nhàng tâm lý, tôn trọng lựa chọn riêng của con và ít ép buộc' },
        { id: 'Y18_Q8_NA', labelVi: 'Không rõ / Khó phân loại' },
      ],
      {
        Y18_Q8_A: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Thiên Mã'] },
        Y18_Q8_B: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thiên Tướng', 'Văn Xương'] },
        Y18_Q8_C: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Vũ Khúc', 'Thái Dương', 'Cự Môn', 'Liêm Trinh'] },
        Y18_Q8_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thái Âm', 'Thiên Đồng', 'Tử Vi', 'Thiên Cơ'] },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Thực tế sự gắn kết giữa bạn với cha mẹ ở tuổi 18–24 thiên về trạng thái nào?',
      [
        { id: 'Y18_Q9_A', labelVi: 'Cha mẹ là hậu phương tài chính – tinh thần vững vàng, giao tiếp rất thuận hòa' },
        { id: 'Y18_Q9_B', labelVi: 'Bất đồng quan điểm rõ với cha hoặc mẹ, ít chia sẻ chuyện riêng hoặc sớm tự lập xa nhà' },
        { id: 'Y18_Q9_C', labelVi: 'Hòa nhã chừng mực, giữ sự độc lập vừa phải' },
        { id: 'Y18_Q9_NA', labelVi: 'Không muốn chia sẻ / Không rõ' },
      ],
      {
        Y18_Q9_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
        Y18_Q9_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phụ Mẫu' },
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Địa Kiếp'] },
          ],
        },
        Y18_Q9_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Mối tình nghiêm túc đầu tiên (hoặc xu hướng tình cảm từ 18 đến 24 tuổi) của bạn phản ánh đặc điểm nào?',
      [
        { id: 'Y18_Q10_A', labelVi: 'Quen qua môi trường học tập/công việc và gắn bó bền bỉ, ổn định lâu dài' },
        { id: 'Y18_Q10_B', labelVi: 'Có chênh lệch tuổi tác/nền tảng rõ hoặc từng trải qua giai đoạn yêu xa khác tỉnh/nước' },
        { id: 'Y18_Q10_C', labelVi: 'Tập trung hoàn toàn vào học tập sự nghiệp, chưa từng có mối quan hệ kéo dài trên 1 năm' },
        { id: 'Y18_Q10_D', labelVi: 'Từng có bước ngoặt chia tay hoặc biến cố cảm xúc sâu sắc trước tuổi 24' },
        { id: 'Y18_Q10_NA', labelVi: 'Không rõ / Không thuộc các mẫu trên' },
      ],
      {
        Y18_Q10_A: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Tướng', 'Tả Phụ'] },
        Y18_Q10_B: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Lương', 'Thiên Mã', 'Thái Dương', 'Thiên Cơ'] },
        Y18_Q10_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Cô Thần', 'Quả Tú', 'Vũ Khúc'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
        Y18_Q10_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Phá Quân', 'Thất Sát', 'Liêm Trinh'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Nguồn hỗ trợ quan trọng nhất giúp bạn có cơ hội thực tập, học bổng hoặc dự án đầu tiên thường đến từ đâu?',
      [
        { id: 'Y18_Q11_A', labelVi: 'Thầy cô hướng dẫn, đàn anh đàn chị khóa trên hoặc người cố vấn lớn tuổi' },
        { id: 'Y18_Q11_B', labelVi: 'Nhóm bạn thân cùng lớp, câu lạc bộ sinh viên hoặc cộng đồng chuyên ngành' },
        { id: 'Y18_Q11_C', labelVi: 'Hoàn toàn tự nộp hồ sơ cạnh tranh công khai không qua giới thiệu' },
        { id: 'Y18_Q11_D', labelVi: 'Mạng lưới quen biết của cha mẹ hoặc người thân trong gia đình' },
        { id: 'Y18_Q11_NA', labelVi: 'Chưa từng đi thực tập hoặc nhiều nguồn đan xen' },
      ],
      {
        Y18_Q11_A: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Thiên Khôi', 'Thiên Việt', 'Thiên Lương', 'Văn Xương'] },
        Y18_Q11_B: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Đồng', 'Tham Lang'] },
        Y18_Q11_C: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Thất Sát', 'Vũ Khúc', 'Cô Thần', 'Kình Dương'] },
        Y18_Q11_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương', 'Lộc Tồn'] },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Khi đối mặt áp lực thi cử hoặc biến cố đầu đời, điểm tựa tinh thần từ gia đình – dòng họ của bạn giống mẫu nào?',
      [
        { id: 'Y18_Q12_A', labelVi: 'Hậu phương gia đình – dòng họ hòa thuận vững vàng, dễ tìm thấy sự nâng đỡ tinh thần' },
        { id: 'Y18_Q12_B', labelVi: 'Tự gồng gánh áp lực một mình, hay suy tư căng thẳng hoặc ít chia sẻ khó khăn với họ hàng' },
        { id: 'Y18_Q12_C', labelVi: 'Đời sống tinh thần bình ổn, tự cân bằng dần theo thời gian' },
        { id: 'Y18_Q12_NA', labelVi: 'Không rõ / Không nghiêng về mẫu nào' },
      ],
      {
        Y18_Q12_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thiên Đồng', 'Thiên Lương', 'Thiên Phủ', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        Y18_Q12_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Phá Quân', 'Thất Sát', 'Địa Không', 'Hỏa Tinh'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phúc Đức' },
          ],
        },
        Y18_Q12_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 3: SOMATIC_APPEARANCE (6 questions) ──
    makeQ(
      'SOMATIC_APPEARANCE',
      'Nếu từng có vết sẹo nhỏ, nhổ răng khôn lệch hoặc bên cơ vai – cổ hay mỏi hơn khi ngồi học, chúng tập trung ở phía nào?',
      [
        { id: 'Y18_Q13_A', labelVi: 'Tập trung rõ hơn ở nửa người bên trái hoặc vùng đầu mặt' },
        { id: 'Y18_Q13_B', labelVi: 'Tập trung rõ hơn ở nửa người bên phải' },
        { id: 'Y18_Q13_NA', labelVi: 'Cân bằng hai bên / Chưa từng có sẹo hay tiểu phẫu' },
      ],
      {
        Y18_Q13_A: { op: 'menh_branch_parity', parity: 0 },
        Y18_Q13_B: { op: 'menh_branch_parity', parity: 1 },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Trong giai đoạn 18–24 tuổi, tình trạng sức khỏe nào từng khiến bạn phải đi khám hoặc chú ý theo dõi nhiều lần nhất?',
      [
        { id: 'Y18_Q14_A', labelVi: 'Mất ngủ, đau nửa đầu, căng thẳng thần kinh hoặc tăng độ cận nhanh' },
        { id: 'Y18_Q14_B', labelVi: 'Đau dạ dày, trào ngược thực quản hoặc rối loạn tiêu hóa khi ăn uống thất thường' },
        { id: 'Y18_Q14_C', labelVi: 'Viêm xoang, viêm mũi dị ứng, đường hô hấp hoặc đau mỏi xương khớp' },
        { id: 'Y18_Q14_D', labelVi: 'Mụn nội tiết, dị ứng da liễu hoặc chấn thương khớp khi tập thể thao' },
        { id: 'Y18_Q14_NA', labelVi: 'Khỏe mạnh, hầu như không phải khám bệnh' },
      ],
      {
        Y18_Q14_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thiên Cơ', 'Thái Dương', 'Thái Âm', 'Linh Tinh'] },
        Y18_Q14_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Đồng', 'Cự Môn'] },
        Y18_Q14_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Kình Dương', 'Đà La'] },
        Y18_Q14_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Liêm Trinh', 'Tham Lang', 'Phá Quân', 'Hỏa Tinh'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Về tạng người và đường nét gương mặt của bạn ở tuổi trưởng thành sớm, mô tả nào sát thực tế nhất?',
      [
        { id: 'Y18_Q15_A', labelVi: 'Khung vai vững chắc, gương mặt vuông hoặc đầy đặn, giọng nói trầm ổn' },
        { id: 'Y18_Q15_B', labelVi: 'Tạng người thanh mảnh hoặc cao gầy, nét mặt dài gọn, ánh nhìn linh hoạt' },
        { id: 'Y18_Q15_C', labelVi: 'Đường nét mềm mại tròn trịa, da sáng hoặc dễ tăng cân khi ít vận động' },
        { id: 'Y18_Q15_D', labelVi: 'Đường nét góc cạnh sắc nét, ánh mắt sâu mạnh, biểu cảm rõ rệt khi nói chuyện' },
        { id: 'Y18_Q15_NA', labelVi: 'Thể hình cân đối phổ thông, không nổi trội một kiểu' },
      ],
      {
        Y18_Q15_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Vũ Khúc'] },
        Y18_Q15_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thiên Lương', 'Thái Dương', 'Thất Sát'] },
        Y18_Q15_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng', 'Tham Lang'] },
        Y18_Q15_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Liêm Trinh', 'Phá Quân', 'Cự Môn'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Khi thức khuya học tập hoặc làm việc cường độ cao nhiều ngày liên tiếp, phản ứng cơ địa nhiệt – hàn của bạn ra sao?',
      [
        { id: 'Y18_Q16_A', labelVi: 'Cơ địa thiên nhiệt: dễ nổi mụn nóng trong, nhiệt miệng, khô rát mắt hoặc tim đập nhanh khi uống cà phê' },
        { id: 'Y18_Q16_B', labelVi: 'Cơ địa thiên hàn: bàn chân dễ lạnh, nhạy gió điều hòa, dễ mệt lả khi trời ẩm lạnh' },
        { id: 'Y18_Q16_C', labelVi: 'Cơ địa trung tính, ít phản ứng cực đoan với nóng hay lạnh' },
        { id: 'Y18_Q16_NA', labelVi: 'Không rõ' },
      ],
      {
        Y18_Q16_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Dương', 'Hỏa Tinh'] },
          ],
        },
        Y18_Q16_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Âm', 'Thiên Đồng', 'Cự Môn', 'Đà La'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng'] },
          ],
        },
        Y18_Q16_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Về tiền sử chấn thương thể thao, tiểu phẫu hoặc triệu chứng dai dẳng của bản thân tới tuổi 24:',
      [
        { id: 'Y18_Q17_A', labelVi: 'Từng có ít nhất một lần khâu vết thương, gãy/rạn xương, tiểu phẫu hoặc tai nạn va chạm nhẹ' },
        { id: 'Y18_Q17_B', labelVi: 'Không bị chấn thương lớn nhưng có vấn đề sức khỏe mạn tính âm ỉ (xoang, dạ dày, dị ứng) hay tái lại' },
        { id: 'Y18_Q17_C', labelVi: 'Thể chất bền bỉ, ít bị cả chấn thương lẫn triệu chứng lặp lại' },
        { id: 'Y18_Q17_NA', labelVi: 'Không rõ' },
      ],
      {
        Y18_Q17_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Kình Dương', 'Hỏa Tinh', 'Địa Kiếp', 'Thiên Hình', 'Thất Sát'] },
        Y18_Q17_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Tật Ách', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Đà La', 'Linh Tinh', 'Địa Không'] },
            { op: 'palace_has_tuan_triet', palace: 'Tật Ách' },
          ],
        },
        Y18_Q17_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Khi mới gặp lần đầu trong môi trường đại học hoặc phỏng vấn, người khác thường nhận xét khí chất bề ngoài của bạn thế nào?',
      [
        { id: 'Y18_Q18_A', labelVi: 'Nhã nhặn, dễ gần, ngoại hình có duyên hoặc toát nét thư sinh – nghệ sĩ' },
        { id: 'Y18_Q18_B', labelVi: 'Nghiêm nghị, ánh nhìn sắc lạnh hoặc tạo cảm giác khó tiếp cận lúc ban đầu' },
        { id: 'Y18_Q18_C', labelVi: 'Hài hòa bình dị, không quá thiên về vẻ mềm mại hay sắc lạnh' },
        { id: 'Y18_Q18_NA', labelVi: 'Không rõ nhận xét của người mới gặp' },
      ],
      {
        Y18_Q18_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Văn Xương', 'Văn Khúc', 'Hồng Loan', 'Đào Hoa', 'Thiên Hỷ'] },
        Y18_Q18_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Đà La', 'Thiên Hình', 'Thất Sát', 'Phá Quân', 'Cô Thần'] },
        Y18_Q18_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 4: RETRODICTIVE_EVENTS (6 questions) ──
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Quỹ đạo học tập và dịch chuyển địa bàn sống của bạn từ năm 18 tuổi tới nay diễn ra thế nào?',
      [
        { id: 'Y18_Q19_A', labelVi: 'Đi thẳng một chuyên ngành chọn từ đầu, bước ngoặt lớn đến từ một kỳ thi tuyển duy nhất' },
        { id: 'Y18_Q19_B', labelVi: 'Học tập và làm việc ngay tại địa phương gia đình hoặc ưu tiên nền tảng ổn định ít xê dịch' },
        { id: 'Y18_Q19_C', labelVi: 'Rời quê đi tỉnh/nước khác ngay tuổi 18 hoặc từng chủ động rẽ ngang đổi ngành học' },
        { id: 'Y18_Q19_NA', labelVi: 'Lộ trình khác / Không xác định rõ' },
      ],
      {
        Y18_Q19_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        Y18_Q19_B: { op: 'menh_branch_group', group: 'TU_MO' },
        Y18_Q19_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhịp bứt phá về học tập, thành tích hoặc tự lập đầu đời của bạn diễn ra theo kiểu nào?',
      [
        { id: 'Y18_Q20_A', labelVi: 'Bật lên khá sớm, linh hoạt thích nghi nhanh với môi trường mới và dễ xoay xở' },
        { id: 'Y18_Q20_B', labelVi: 'Tích lũy bền bỉ theo chiều sâu học thuật, càng học lên cao càng vững chắc' },
        { id: 'Y18_Q20_C', labelVi: 'Rất rõ ràng nguyên tắc, sớm định hình chuyên môn cứng hoặc kỹ năng nghề nghiệp cụ thể' },
        { id: 'Y18_Q20_D', labelVi: 'Giai đoạn đầu có sự chậm nhịp hoặc thử sai rồi mới tăng tốc mạnh từ sau tuổi 20' },
        { id: 'Y18_Q20_NA', labelVi: 'Nhịp phát triển đều, không có giai đoạn phân hóa rõ' },
      ],
      {
        Y18_Q20_A: { op: 'cuc_in', cucNumbers: [2] },
        Y18_Q20_B: { op: 'cuc_in', cucNumbers: [3] },
        Y18_Q20_C: { op: 'cuc_in', cucNumbers: [4] },
        Y18_Q20_D: { op: 'cuc_in', cucNumbers: [5, 6] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Khoản thu nhập tự kiếm đáng kể đầu tiên (hoặc chuyên ngành cốt lõi) của bạn ở tuổi 18–24 thuộc mảng nào?',
      [
        { id: 'Y18_Q21_A', labelVi: 'Nghiên cứu, lập trình, phân tích dữ liệu hoặc nhận dự án độc lập làm từ xa' },
        { id: 'Y18_Q21_B', labelVi: 'Giảng dạy, gia sư, biên tập, thiết kế hoặc trợ giảng học thuật' },
        { id: 'Y18_Q21_C', labelVi: 'Kinh doanh, truyền thông, tổ chức sự kiện hoặc bán hàng trực tiếp' },
        { id: 'Y18_Q21_D', labelVi: 'Kỹ thuật vận hành, tài chính kế toán hoặc thực tập doanh nghiệp quy chuẩn' },
        { id: 'Y18_Q21_NA', labelVi: 'Chưa đi làm hoặc đa dạng không phân nhóm' },
      ],
      {
        Y18_Q21_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Cự Môn', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Kỵ'] },
          ],
        },
        Y18_Q21_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Văn Xương', 'Văn Khúc', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Khoa'] },
          ],
        },
        Y18_Q21_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thái Dương', 'Tham Lang', 'Thiên Mã'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Lộc'] },
          ],
        },
        Y18_Q21_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Vũ Khúc', 'Thiên Phủ', 'Thất Sát', 'Tử Vi'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Quyền'] },
          ],
        },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Chuyện quản lý tiền sinh hoạt và khoản tiết kiệm cá nhân đầu tiên ở tuổi 18–24 của bạn có đặc điểm nào?',
      [
        { id: 'Y18_Q22_A', labelVi: 'Sớm có quỹ tiết kiệm hoặc đầu tư nhỏ có kỷ luật ngay từ những năm đại học' },
        { id: 'Y18_Q22_B', labelVi: 'Từng có một lần hao hụt tiền đáng nhớ do mua sắm bốc đồng, cho mượn hoặc đầu tư thử' },
        { id: 'Y18_Q22_C', labelVi: 'Thu chi vừa đủ dùng theo từng tháng, chưa có biến động lớn' },
        { id: 'Y18_Q22_NA', labelVi: 'Chưa tự quản lý tài chính riêng' },
      ],
      {
        Y18_Q22_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Tài Bạch', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
            { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Lộc Tồn', 'Thiên Phủ', 'Vũ Khúc'] },
          ],
        },
        Y18_Q22_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Địa Không', 'Địa Kiếp', 'Phá Quân'] },
            { op: 'palace_has_sihua', palace: 'Tài Bạch', transforms: ['Hóa Kỵ'] },
          ],
        },
        Y18_Q22_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Khi bước vào môi trường học tập hay làm việc mới xa nơi sinh ra, trải nghiệm thích nghi bên ngoài của bạn giống mẫu nào?',
      [
        { id: 'Y18_Q23_A', labelVi: 'Thích xê dịch, nhanh chóng mở rộng quan hệ xã hội và dễ gặp cơ hội ở tỉnh/nước ngoài' },
        { id: 'Y18_Q23_B', labelVi: 'Ưu tiên chỗ ở và sinh hoạt yên ổn quen thuộc, ít thay đổi môi trường' },
        { id: 'Y18_Q23_C', labelVi: 'Khi ra ngoài dễ gặp thử thách cạnh tranh gay gắt hoặc phải tự bươn chải một mình' },
        { id: 'Y18_Q23_NA', labelVi: 'Trung tính / Chưa từng sống xa nơi sinh' },
      ],
      {
        Y18_Q23_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thiên Cơ', 'Tham Lang'] },
            { op: 'palace_has_sihua', palace: 'Thiên Di', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        Y18_Q23_B: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'] },
        Y18_Q23_C: {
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
      'Khoảng cách sinh sống và hoàn cảnh chỗ ở hiện tại của bạn so với gia đình gốc thuộc nhóm nào?',
      [
        { id: 'Y18_Q24_A', labelVi: 'Sống chung nhà hoặc ở cùng thành phố, điều kiện nhà cửa gia đình ổn định vững vàng' },
        { id: 'Y18_Q24_B', labelVi: 'Đang thuê trọ/ký túc xá xa nhà hoặc đã thay đổi chỗ ở nhiều lần trong vài năm qua' },
        { id: 'Y18_Q24_C', labelVi: 'Ở cách một quãng trung bình, đi về định kỳ và ít xáo trộn lớn' },
        { id: 'Y18_Q24_NA', labelVi: 'Không rõ' },
      ],
      {
        Y18_Q24_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Phủ', 'Thái Âm', 'Lộc Tồn', 'Tử Vi'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        Y18_Q24_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp', 'Thiên Mã'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Kỵ'] },
          ],
        },
        Y18_Q24_C: { op: 'otherwise' },
      },
    ),
  ],
};
