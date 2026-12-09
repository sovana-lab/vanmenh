/**
 * Cohort 4: 41_PLUS (minAge: 41, maxAge: 120) — 24 Classical 100% ChartIR-Driven Questions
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

export const COHORT_41_PLUS = {
  ageCohort: '41_PLUS',
  minAge: 41,
  maxAge: 120,
  prefix: 'RB-41P',
  questions: [
    // ── AXIS 1: PERSONALITY_SHADOW (6 questions) ──
    makeQ(
      'PERSONALITY_SHADOW',
      'Từ ngưỡng trung niên trở đi, trụ cột nào thực tế chi phối lớn nhất sự an yên và quyết định của bạn?',
      [
        { id: 'S41_Q1_A', labelVi: 'Đời sống tinh thần tự tại, sức khỏe dưỡng sinh và triết lý sống riêng' },
        { id: 'S41_Q1_B', labelVi: 'Uy tín nghề nghiệp, vai trò dẫn dắt tổ chức hoặc cố vấn chuyên môn' },
        { id: 'S41_Q1_C', labelVi: 'Quản trị tài sản đầu tư, giao thương đối ngoại hoặc đi lại giữa nhiều nơi' },
        { id: 'S41_Q1_D', labelVi: 'Sự hòa thuận của bạn đời và đời sống quây quần bên gia đình nhỏ' },
        { id: 'S41_Q1_NA', labelVi: 'Hài hòa đều các phương diện' },
      ],
      {
        S41_Q1_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        S41_Q1_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        S41_Q1_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        S41_Q1_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Nhìn lại bản tính xuyên suốt hơn 40 năm qua, cốt cách điều hành cuộc sống của bạn nghiêng về mẫu nào?',
      [
        { id: 'S41_Q2_A', labelVi: 'Chững chạc uy nghiêm, thích nắm vai trò chủ chốt và giữ chuẩn mực kỷ cương rõ ràng' },
        { id: 'S41_Q2_B', labelVi: 'Thâm trầm mưu lược, thích cân nhắc thiệt hơn thấu đáo rồi mới hành động' },
        { id: 'S41_Q2_C', labelVi: 'Quả quyết táo bạo, chịu đựng sóng gió lớn tốt và dám tái thiết khi cần thiết' },
        { id: 'S41_Q2_D', labelVi: 'Khéo ăn nói, giàu trải nghiệm nhân sinh, coi trọng sự tự do và niềm vui hưởng thụ' },
        { id: 'S41_Q2_NA', labelVi: 'Dung hòa nhiều nét tính cách' },
      ],
      {
        S41_Q2_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        S41_Q2_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        S41_Q2_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        S41_Q2_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi đứng trước các ngã rẽ lớn trong đời (đổi nghề, lập nghiệp, chọn nơi định cư), bạn thường xoay chuyển theo kiểu nào?',
      [
        { id: 'S41_Q3_A', labelVi: 'Kiên định một chủ trương tự vạch sẵn, ít thay đổi dù hoàn cảnh biến động' },
        { id: 'S41_Q3_B', labelVi: 'Uyển chuyển đổi hướng theo thời cuộc và cơ duyên từ môi trường bên ngoài' },
        { id: 'S41_Q3_NA', labelVi: 'Tùy từng giai đoạn không nghiêng hẳn một phía' },
      ],
      {
        S41_Q3_A: { op: 'menh_vo_chinh_dieu', expected: false },
        S41_Q3_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi gặp biến cố gia đình hoặc sức ép tài chính – công việc ở tuổi trung niên, điểm yếu tâm lý nào bạn phải tự kiềm chế nhất?',
      [
        { id: 'S41_Q4_A', labelVi: 'Lo xa quá mức, hay giữ nỗi bận tâm trong lòng khó buông và dễ mất ngủ vì suy tư' },
        { id: 'S41_Q4_B', labelVi: 'Bảo thủ cứng rắn, phản ứng gay gắt khi bị góp ý ngược chiều hoặc thiếu kiên nhẫn với người chậm' },
        { id: 'S41_Q4_C', labelVi: 'Khá điềm tĩnh an nhiên, nhìn thoáng và không để phiền muộn tích tụ sâu' },
        { id: 'S41_Q4_NA', labelVi: 'Không rõ' },
      ],
      {
        S41_Q4_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Địa Không', 'Địa Kiếp', 'Đà La'] },
          ],
        },
        S41_Q4_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Hỏa Tinh', 'Linh Tinh'] },
          ],
        },
        S41_Q4_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Ở độ tuổi sau 40, đời sống cộng đồng, dòng họ và nhu cầu tinh thần ngoài gia đình của bạn nghiêng về hướng nào?',
      [
        { id: 'S41_Q5_A', labelVi: 'Tích cực tham gia sinh hoạt cộng đồng, hội đồng hương, thiện nguyện hoặc dẫn dắt thế hệ trẻ' },
        { id: 'S41_Q5_B', labelVi: 'Ưa không gian riêng yên tĩnh tại nhà, đọc sách – dưỡng sinh hoặc chiêm nghiệm tâm linh' },
        { id: 'S41_Q5_C', labelVi: 'Vẫn giữ nhịp làm việc – đầu tư – chinh phục mục tiêu cao, khó ngồi yên một chỗ' },
        { id: 'S41_Q5_D', labelVi: 'Thích hội họp bạn cũ, du lịch thưởng ngoạn và giữ mạng lưới giao du rộng rãi' },
        { id: 'S41_Q5_NA', labelVi: 'Tham gia ở mức vừa phải tùy dịp' },
      ],
      {
        S41_Q5_A: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        S41_Q5_B: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thái Dương', 'Thái Âm', 'Thiên Cơ', 'Thiên Đồng'] },
        S41_Q5_C: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        S41_Q5_D: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tham Lang', 'Cự Môn', 'Văn Xương', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Nhìn lại nửa đời đã qua, trải nghiệm rèn giũa bản lĩnh nào đúng với hành trình trưởng thành của bạn nhất?',
      [
        { id: 'S41_Q6_A', labelVi: 'Tiền vận nhiều thử thách trắc trở hoặc từng phải làm lại từ đầu rồi trung vận mới vững vàng' },
        { id: 'S41_Q6_B', labelVi: 'Sống nguyên tắc, tự lập rất mạnh và luôn giữ thế chủ động trong mọi quyết định lớn' },
        { id: 'S41_Q6_C', labelVi: 'Tính tình ôn hòa, chuộng sự an toàn bền vững hơn là mạo hiểm đối đầu' },
        { id: 'S41_Q6_NA', labelVi: 'Không nghiêng hẳn về kiểu nào' },
      ],
      {
        S41_Q6_A: {
          op: 'or',
          args: [
            { op: 'palace_has_tuan_triet', palace: 'Mệnh' },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
          ],
        },
        S41_Q6_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Vũ Khúc', 'Thất Sát', 'Kình Dương'] },
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền', 'Hóa Khoa'] },
          ],
        },
        S41_Q6_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 2: KINSHIP_ORIGIN (6 questions) ──
    makeQ(
      'KINSHIP_ORIGIN',
      'Nhìn suốt chặng đời trung niên, mối liên kết thực tế giữa bạn và anh chị em ruột khớp với bức tranh nào nhất?',
      [
        { id: 'S41_Q7_A', labelVi: 'Là con một hoặc người tự gánh phần lớn việc hương khói, chăm lo song thân độc lập' },
        { id: 'S41_Q7_B', labelVi: 'Anh chị em sống xa nhau hoặc tách bạch kinh tế hoàn toàn suốt nhiều thập kỷ' },
        { id: 'S41_Q7_C', labelVi: 'Là người giữ vai trò trưởng tộc/điều phối chính khi đại gia đình có việc lớn' },
        { id: 'S41_Q7_D', labelVi: 'Anh chị em thuận hòa nâng đỡ nhau qua nhiều biến cố kinh tế và gia đình' },
        { id: 'S41_Q7_NA', labelVi: 'Không thuộc các mẫu nổi bật trên' },
      ],
      {
        S41_Q7_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        S41_Q7_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        S41_Q7_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        S41_Q7_D: {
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
      'Nhìn lại hành trình hôn nhân qua ngưỡng tuổi 40, diễn tiến thực tế của bạn thuộc trường hợp nào?',
      [
        { id: 'S41_Q8_A', labelVi: 'Chung thủy gắn bó một cuộc hôn nhân bền bỉ trên 15 năm, ít sóng gió lớn' },
        { id: 'S41_Q8_B', labelVi: 'Vợ chồng cùng hợp sức làm ăn hoặc bạn đời là hậu phương kinh tế vững vàng' },
        { id: 'S41_Q8_C', labelVi: 'Từng có giai đoạn xa cách địa lý dài hoặc trải qua biến cố chia ly, tái hôn' },
        { id: 'S41_Q8_D', labelVi: 'Kết hôn rất muộn sau tuổi 33 hoặc lựa chọn sống độc thân tự chủ lâu dài' },
        { id: 'S41_Q8_NA', labelVi: 'Không thuộc các nhóm trên / Không tiện chia sẻ' },
      ],
      {
        S41_Q8_A: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng'] },
        S41_Q8_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thái Âm', 'Thái Dương', 'Lộc Tồn'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        S41_Q8_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Phá Quân', 'Thất Sát', 'Liêm Trinh', 'Thiên Mã'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
          ],
        },
        S41_Q8_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Cô Thần', 'Quả Tú', 'Vũ Khúc'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Về sức khỏe và sự trường thọ của song thân (cha mẹ), thực tế gia đình bạn khớp với trường hợp nào hơn?',
      [
        { id: 'S41_Q9_A', labelVi: 'Cả cha và mẹ đều khỏe mạnh, sống thọ trên 75 tuổi và ít bệnh nặng kéo dài' },
        { id: 'S41_Q9_B', labelVi: 'Từng có biến cố sức khỏe lớn của cha hoặc mẹ trước khi bạn bước sang tuổi 30' },
        { id: 'S41_Q9_C', labelVi: 'Cha mẹ sức khỏe ở mức trung bình, phát sinh bệnh tuổi già sau tuổi 65' },
        { id: 'S41_Q9_NA', labelVi: 'Không rõ / Không tiện chia sẻ' },
      ],
      {
        S41_Q9_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Lương', 'Thiên Phủ', 'Tử Vi', 'Thiên Đồng'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q9_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Kỵ'] },
          ],
        },
        S41_Q9_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Nhìn lại chặng đường con cái trưởng thành đến hiện tại, đặc điểm nào phản ánh đúng nhất tình hình gia đình bạn?',
      [
        { id: 'S41_Q10_A', labelVi: 'Con cái có cá tính độc lập mạnh, đi học hoặc lập nghiệp xa cha mẹ từ sớm' },
        { id: 'S41_Q10_B', labelVi: 'Con cái hiền hòa gắn bó, sống gần cha mẹ và thường xuyên sum họp đầm ấm' },
        { id: 'S41_Q10_C', labelVi: 'Không có con hoặc con cái ở mức bình hòa không nghiêng rõ hai cực trên' },
        { id: 'S41_Q10_NA', labelVi: 'Không muốn cung cấp / Không rõ' },
      ],
      {
        S41_Q10_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thất Sát', 'Phá Quân', 'Thiên Mã', 'Vũ Khúc'] },
            { op: 'palace_has_tuan_triet', palace: 'Tử Tức' },
          ],
        },
        S41_Q10_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thiên Đồng', 'Thái Âm', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Tử Tức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q10_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Nhìn lại mạng lưới bạn bè, đồng nghiệp và cộng sự gắn bó suốt chặng đời trung niên, thực tế nào đúng với bạn nhất?',
      [
        { id: 'S41_Q11_A', labelVi: 'Có đội ngũ cộng sự, học trò hoặc bạn bè tri kỷ tin cậy gắn bó và trợ lực bền bỉ nhiều năm' },
        { id: 'S41_Q11_B', labelVi: 'Từng chịu thiệt thòi rõ rệt do tin nhầm bạn bè – đối tác nên càng về sau càng thu hẹp giao du' },
        { id: 'S41_Q11_C', labelVi: 'Quan hệ xã giao lịch sự, rạch ròi lợi ích và ít phát sinh ân oán sâu' },
        { id: 'S41_Q11_NA', labelVi: 'Không rõ / Không có trải nghiệm nổi bật' },
      ],
      {
        S41_Q11_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt', 'Thiên Phủ'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q11_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Kình Dương', 'Đà La', 'Địa Kiếp', 'Cự Môn'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Nô Bộc' },
          ],
        },
        S41_Q11_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Bối cảnh gia đình thời niên thiếu và cách cha mẹ gây dựng cơ nghiệp thuộc mẫu nào?',
      [
        { id: 'S41_Q12_A', labelVi: 'Cha mẹ bươn chải tự doanh, nhiều thăng trầm hoặc từng phải rời quê lập nghiệp' },
        { id: 'S41_Q12_B', labelVi: 'Cha mẹ làm công chức, giáo dục, y tế hoặc gia đình có nền nếp ổn định lâu năm' },
        { id: 'S41_Q12_C', labelVi: 'Cha mẹ rất nguyên tắc, kỷ luật khắt khe, coi trọng chữ tín và nghề chuyên môn cứng' },
        { id: 'S41_Q12_D', labelVi: 'Gia đình sống chan hòa tình cảm, ít áp đặt nặng nề lên đường đi của con cái' },
        { id: 'S41_Q12_NA', labelVi: 'Không rõ' },
      ],
      {
        S41_Q12_A: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Thiên Mã'] },
        S41_Q12_B: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thiên Tướng', 'Văn Xương'] },
        S41_Q12_C: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Vũ Khúc', 'Thái Dương', 'Cự Môn', 'Liêm Trinh'] },
        S41_Q12_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thái Âm', 'Thiên Đồng', 'Tử Vi', 'Thiên Cơ'] },
      },
    ),

    // ── AXIS 3: SOMATIC_APPEARANCE (6 questions) ──
    makeQ(
      'SOMATIC_APPEARANCE',
      'Nếu từng trải qua phẫu thuật, vết sẹo lưu niệm hoặc đau nhức khớp mạn tính, vị trí dễ thấy nhất nằm ở phía nào?',
      [
        { id: 'S41_Q13_A', labelVi: 'Tập trung rõ hơn ở nửa người bên trái hoặc vùng đầu mặt' },
        { id: 'S41_Q13_B', labelVi: 'Tập trung rõ hơn ở nửa người bên phải' },
        { id: 'S41_Q13_NA', labelVi: 'Không có sẹo phẫu thuật hay lệch đau rõ hai bên' },
      ],
      {
        S41_Q13_A: { op: 'menh_branch_parity', parity: 0 },
        S41_Q13_B: { op: 'menh_branch_parity', parity: 1 },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Trong hồ sơ y tế giai đoạn sau tuổi 40, nhóm vấn đề sức khỏe mạn tính nào bạn cần quản lý định kỳ nhất?',
      [
        { id: 'S41_Q14_A', labelVi: 'Tim mạch, huyết áp hoặc thị lực đục thủy tinh thể – lão thị sớm' },
        { id: 'S41_Q14_B', labelVi: 'Đường huyết, mỡ máu, gan nhiễm mỡ hoặc chuyển hóa nội tiết' },
        { id: 'S41_Q14_C', labelVi: 'Xương khớp, thoái hóa cột sống hoặc bệnh lý hô hấp theo mùa' },
        { id: 'S41_Q14_D', labelVi: 'Dạ dày, đường ruột tiêu hóa hoặc rối loạn giấc ngủ thần kinh' },
        { id: 'S41_Q14_NA', labelVi: 'Chưa có bệnh lý mạn tính nào cần dùng thuốc đều' },
      ],
      {
        S41_Q14_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh'] },
        S41_Q14_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Âm', 'Thiên Đồng', 'Tham Lang', 'Phá Quân'] },
        S41_Q14_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Kình Dương', 'Đà La'] },
        S41_Q14_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Cơ', 'Cự Môn'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Về dáng vóc và nét diện mạo chủ đạo của bạn bước sang tuổi trung niên, mô tả nào gần thực tế nhất?',
      [
        { id: 'S41_Q15_A', labelVi: 'Dáng người dày dặn uy nghi, khuôn mặt vuông đầy, giọng nói trầm ấm vang' },
        { id: 'S41_Q15_B', labelVi: 'Tạng người gọn gàng thanh mảnh, ít phát phì, nét mặt dài sáng' },
        { id: 'S41_Q15_C', labelVi: 'Gương mặt phúc hậu tròn đầy, sắc diện hiền hòa, dễ tăng cân trung niên' },
        { id: 'S41_Q15_D', labelVi: 'Đường nét sắc gọn cá tính, ánh mắt tinh anh mạnh mẽ, phong thái dứt khoát' },
        { id: 'S41_Q15_NA', labelVi: 'Dáng người cân đối phổ thông' },
      ],
      {
        S41_Q15_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Vũ Khúc'] },
        S41_Q15_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thiên Lương', 'Thái Dương', 'Thất Sát'] },
        S41_Q15_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng', 'Tham Lang'] },
        S41_Q15_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Liêm Trinh', 'Phá Quân', 'Cự Môn'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Về đặc trưng cơ địa nhiệt – hàn ở tuổi sau 40, cơ thể bạn dễ phản ứng theo kiểu nào hơn?',
      [
        { id: 'S41_Q16_A', labelVi: 'Cơ địa thiên nhiệt: dễ bốc nóng mặt, khô mắt, huyết áp dao động tăng khi mệt hoặc trời nóng' },
        { id: 'S41_Q16_B', labelVi: 'Cơ địa thiên hàn: thường lạnh bàn chân, nhạy gió lạnh, ê mỏi lưng gối khi giao mùa' },
        { id: 'S41_Q16_C', labelVi: 'Cơ địa quân bình, ít nhạy nóng lạnh cực đoan' },
        { id: 'S41_Q16_NA', labelVi: 'Không rõ' },
      ],
      {
        S41_Q16_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Dương', 'Hỏa Tinh'] },
          ],
        },
        S41_Q16_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Âm', 'Thiên Đồng', 'Cự Môn', 'Đà La'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng'] },
          ],
        },
        S41_Q16_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Nhìn lại suốt hơn 40 năm sức khỏe, kiểu can thiệp y tế nào bạn từng trải qua rõ nhất?',
      [
        { id: 'S41_Q17_A', labelVi: 'Từng trải qua phẫu thuật, khâu vết thương lớn hoặc chấn thương xương khớp rõ rệt' },
        { id: 'S41_Q17_B', labelVi: 'Ít đụng dao kéo nhưng có bệnh lý mạn tính âm ỉ cần uống thuốc/dưỡng sinh lâu dài' },
        { id: 'S41_Q17_C', labelVi: 'Sức đề kháng tốt, hiếm khi phải nhập viện hay điều trị dài ngày' },
        { id: 'S41_Q17_NA', labelVi: 'Không rõ' },
      ],
      {
        S41_Q17_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Kình Dương', 'Hỏa Tinh', 'Địa Kiếp', 'Thiên Hình', 'Thất Sát'] },
        S41_Q17_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Tật Ách', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Đà La', 'Linh Tinh', 'Địa Không'] },
            { op: 'palace_has_tuan_triet', palace: 'Tật Ách' },
          ],
        },
        S41_Q17_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Phong thái bề ngoài của bạn khi tiếp xúc với thế hệ trẻ hoặc đối tác mới thường gợi cảm giác nào?',
      [
        { id: 'S41_Q18_A', labelVi: 'Trẻ trung hơn tuổi thật, nét mặt nho nhã hiền hòa và dễ tạo thiện cảm' },
        { id: 'S41_Q18_B', labelVi: 'Uy nghiêm sắc sảo, tạo khoảng cách kính nể hoặc có khí chất rất mạnh' },
        { id: 'S41_Q18_C', labelVi: 'Giản dị cân bằng, không quá nghiêm nghị cũng không quá mềm mại' },
        { id: 'S41_Q18_NA', labelVi: 'Không rõ' },
      ],
      {
        S41_Q18_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Văn Xương', 'Văn Khúc', 'Hồng Loan', 'Đào Hoa', 'Thiên Hỷ'] },
        S41_Q18_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Đà La', 'Thiên Hình', 'Thất Sát', 'Phá Quân', 'Cô Thần'] },
        S41_Q18_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 4: RETRODICTIVE_EVENTS (6 questions) ──
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Tổng kết quãng đường lập nghiệp hơn 20 năm qua, bản đồ địa lý sống và làm việc của bạn thuộc kiểu nào?',
      [
        { id: 'S41_Q19_A', labelVi: 'Giữ một trục nghề nghiệp chính xuyên suốt với 1–2 dấu mốc thăng tiến định hình tên tuổi' },
        { id: 'S41_Q19_B', labelVi: 'Gắn bó trọn vẹn tại quê hương hoặc một thành phố cố định, hầu như không chuyển vùng' },
        { id: 'S41_Q19_C', labelVi: 'Rời quê lập nghiệp phương xa, từng nhiều lần chuyển tỉnh hoặc công tác xuyên vùng' },
        { id: 'S41_Q19_NA', labelVi: 'Diễn biến đan xen / Không rõ một kiểu chính' },
      ],
      {
        S41_Q19_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        S41_Q19_B: { op: 'menh_branch_group', group: 'TU_MO' },
        S41_Q19_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhìn tổng thể nhịp thành tựu đời người, giai đoạn bạn thực sự đứng vững và bứt phá diễn ra theo kiểu nào?',
      [
        { id: 'S41_Q20_A', labelVi: 'Sớm nhạy bén nắm bắt cơ hội, tự lập vững vàng từ khá trẻ trước tuổi 28' },
        { id: 'S41_Q20_B', labelVi: 'Phát triển bền bỉ tuần tự, tích lũy chuyên môn và uy tín tăng dần qua từng thập kỷ' },
        { id: 'S41_Q20_C', labelVi: 'Định hình vị thế rõ ràng quanh mốc tuổi 30 nhờ kỷ luật và thực lực chuyên môn' },
        { id: 'S41_Q20_D', labelVi: 'Tiền vận nhiều thử thách chậm nhịp, thực sự thành tựu rực rỡ từ ngưỡng trung vận trở đi' },
        { id: 'S41_Q20_NA', labelVi: 'Nhịp tiến triển đều không phân mốc rõ' },
      ],
      {
        S41_Q20_A: { op: 'cuc_in', cucNumbers: [2] },
        S41_Q20_B: { op: 'cuc_in', cucNumbers: [3] },
        S41_Q20_C: { op: 'cuc_in', cucNumbers: [4] },
        S41_Q20_D: { op: 'cuc_in', cucNumbers: [5, 6] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhìn lại toàn bộ quá trình sự nghiệp từ tuổi 25 đến sau 40, dấu ấn lớn nhất của bạn gắn với lĩnh vực nào?',
      [
        { id: 'S41_Q21_A', labelVi: 'Quản trị cơ quan, điều hành tổ chức, hành chính hoặc giáo dục – y tế' },
        { id: 'S41_Q21_B', labelVi: 'Kinh doanh tự doanh, thương mại, tài chính hoặc đầu tư tài sản' },
        { id: 'S41_Q21_C', labelVi: 'Kỹ thuật chuyên sâu, xây dựng, sản xuất hoặc công nghệ thực chiến' },
        { id: 'S41_Q21_D', labelVi: 'Tư vấn, pháp lý, nghiên cứu học thuật, văn hóa hoặc dịch vụ sáng tạo' },
        { id: 'S41_Q21_NA', labelVi: 'Trải qua nhiều ngành khác nhau không cố định một mảng' },
      ],
      {
        S41_Q21_A: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        S41_Q21_B: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Vũ Khúc', 'Thái Âm', 'Tham Lang', 'Lộc Tồn'] },
        S41_Q21_C: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thất Sát', 'Phá Quân', 'Liêm Trinh', 'Thiên Mã'] },
        S41_Q21_D: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Cự Môn', 'Thái Dương', 'Văn Xương'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhìn lại lịch sử dòng tiền và quản lý tài chính cá nhân hơn 20 năm qua, đặc điểm thực tế nào đúng với bạn nhất?',
      [
        { id: 'S41_Q22_A', labelVi: 'Tích lũy đều đặn và giữ tiền rất chắc, ít khi rơi vào cảnh hụt dòng tiền đột ngột' },
        { id: 'S41_Q22_B', labelVi: 'Nguồn thu lớn đến từ chuyên môn sâu, kinh doanh bền bỉ hoặc bất động sản tích sản dài hạn' },
        { id: 'S41_Q22_C', labelVi: 'Tài chính từng lên xuống biên độ mạnh: có giai đoạn kiếm rất nhanh nhưng cũng từng hao hụt lớn' },
        { id: 'S41_Q22_D', labelVi: 'Dòng tiền xoay vòng liên tục qua nhiều nguồn phụ, hợp tác môi giới hoặc đầu tư đa dạng' },
        { id: 'S41_Q22_NA', labelVi: 'Thu chi bình hòa không có đặc điểm nổi trội' },
      ],
      {
        S41_Q22_A: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Phủ', 'Tử Vi', 'Thiên Tướng', 'Lộc Tồn'] },
        S41_Q22_B: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Vũ Khúc', 'Thái Âm', 'Thái Dương', 'Thiên Lương'] },
        S41_Q22_C: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Phá Quân', 'Thất Sát', 'Địa Không', 'Địa Kiếp'] },
        S41_Q22_D: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Cơ', 'Cự Môn', 'Tham Lang', 'Thiên Đồng'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Trong các chuyến đi xa, công tác liên tỉnh hoặc mở rộng quan hệ xã hội ngoài quê hương suốt mấy chục năm qua:',
      [
        { id: 'S41_Q23_A', labelVi: 'Càng đi xa càng gặp quý nhân, mở rộng làm ăn thuận lợi ngoài địa phương hoặc nước ngoài' },
        { id: 'S41_Q23_B', labelVi: 'Lập nghiệp và sinh sống yên ổn ngay tại địa phương quen thuộc, ít cần di chuyển xa' },
        { id: 'S41_Q23_C', labelVi: 'Ra ngoài bươn chải nhiều vất vả, từng gặp cạnh tranh hoặc biến cố nơi đất khách' },
        { id: 'S41_Q23_NA', labelVi: 'Không có đặc điểm nổi bật' },
      ],
      {
        S41_Q23_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thiên Cơ', 'Tham Lang'] },
            { op: 'palace_has_sihua', palace: 'Thiên Di', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        S41_Q23_B: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'] },
        S41_Q23_C: {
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
      'Giai đoạn bứt phá mạnh nhất về tích lũy nhà đất và tài sản dài hạn trong cuộc đời bạn diễn ra theo nhịp nào?',
      [
        { id: 'S41_Q24_A', labelVi: 'Tích lũy vững từ khá sớm trước tuổi 35 và tiếp tục mở rộng danh mục bất động sản' },
        { id: 'S41_Q24_B', labelVi: 'Có nền tảng gia sản cha mẹ hỗ trợ ban đầu rồi bồi đắp thêm ở trung vận' },
        { id: 'S41_Q24_C', labelVi: 'Tiền vận vất vả, chỉ thực sự vững nhà cửa và tích sản rõ rệt sau tuổi 38–40' },
        { id: 'S41_Q24_D', labelVi: 'Từng trải qua một đợt biến động lớn mất hoặc phải bán tài sản rồi mới gây dựng lại' },
        { id: 'S41_Q24_NA', labelVi: 'Tài sản biến chuyển bình đều không có mốc gãy rõ' },
      ],
      {
        S41_Q24_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thái Âm', 'Vũ Khúc', 'Lộc Tồn'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
          ],
        },
        S41_Q24_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Khoa'] },
          ],
        },
        S41_Q24_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Đồng', 'Tham Lang', 'Thiên Tướng'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
        S41_Q24_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
    ),
  ],
};
