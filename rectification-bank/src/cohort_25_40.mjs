/**
 * Cohort 3: 25_40 (minAge: 25, maxAge: 40) — 24 Objective Anti-Barnum Questions
 * (14 ChartIR-driven + 10 Shichen/Circadian-driven; 0% Địa Chi leakage)
 * Covers career peak-building, marriage, first property & young-family milestones (25–40 tier).
 */

import {
  P_ADJ_PAIRS_4,
  P_ALT_QUAD,
  P_CLOCK_SHIFT1,
  P_HALF_DAY,
  P_PARITY,
  P_QUADRANT,
  P_SEASON_SHIFT,
  P_TAM_HOP,
  P_THAN_PALACE,
  P_TU_LOAI,
  buildAxisMatrix,
  buildPartitionMatrix,
} from './helpers.mjs';

export const COHORT_25_40 = {
  ageCohort: '25_40',
  minAge: 25,
  maxAge: 40,
  prefix: 'RB-2540',
  questions: [
    // ── Q01..Q12: Core Orthogonal & Opposite-Axis Questions (6 Shichen + 6 ChartIR) ──
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Ở độ tuổi 25–40, dấu hiệu cơ thể nào cảnh báo rõ nhất mỗi khi bạn làm việc căng thẳng quá tải nhiều tuần liền?',
      options: [
        { id: 'M25_Q1_A', labelVi: 'Thức giấc nửa đêm về rạng sáng và khó ngủ sâu trở lại' },
        { id: 'M25_Q1_B', labelVi: 'Đau tức thượng vị hoặc rối loạn tiêu hóa vào buổi sáng' },
        { id: 'M25_Q1_C', labelVi: 'Mỏi nhức hốc mắt hoặc nặng đầu rõ rệt vào buổi chiều' },
        { id: 'M25_Q1_D', labelVi: 'Đau mỏi vùng thắt lưng rõ nhất vào cuối ngày làm việc' },
        { id: 'M25_Q1_NA', labelVi: 'Sức khỏe đồng đều / Chưa có triệu chứng lặp lại' },
      ],
      chartPredicates: {
        M25_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
        M25_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
        M25_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
        M25_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
        'M25_Q1_A', 'M25_Q1_B', 'M25_Q1_C', 'M25_Q1_D', 'M25_Q1_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong hàng anh chị em ruột ở tuổi trưởng thành 25–40, vai trò thực tế của bạn khi lo việc chung gia đình là gì?',
      options: [
        { id: 'M25_Q2_A', labelVi: 'Là con một hoặc người tự lo toàn bộ trách nhiệm phụng dưỡng cha mẹ một cách độc lập' },
        { id: 'M25_Q2_B', labelVi: 'Anh chị em sống độc lập rạch ròi tài chính, ít làm ăn hoặc sinh hoạt chung' },
        { id: 'M25_Q2_C', labelVi: 'Là người đứng ra quyết định chính trong mọi việc đại sự và tài sản chung của gia đình' },
        { id: 'M25_Q2_D', labelVi: 'Anh chị em gắn bó hỗ trợ lẫn nhau, từng hùn vốn hoặc đỡ đần việc nhà cho nhau' },
        { id: 'M25_Q2_NA', labelVi: 'Không rõ / Trường hợp đặc thù khác' },
      ],
      chartPredicates: {
        M25_Q2_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        M25_Q2_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        M25_Q2_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        M25_Q2_D: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [3] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
        'M25_Q2_A', 'M25_Q2_B', 'M25_Q2_C', 'M25_Q2_D', 'M25_Q2_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Nhìn lại chặng lập nghiệp từ 25 tuổi trở đi, quỹ đạo dịch chuyển địa bàn làm việc và chuyên môn chính của bạn diễn ra thế nào?',
      options: [
        { id: 'M25_Q3_A', labelVi: 'Đi sâu một chuyên môn cốt lõi với bước ngoặt thăng tiến rõ theo từng mốc năm' },
        { id: 'M25_Q3_B', labelVi: 'Bám trụ ổn định một vùng đất và công việc lâu dài, rất ít khi đổi chỗ ở' },
        { id: 'M25_Q3_C', labelVi: 'Từng chuyển vùng lập nghiệp từ 30 km trở lên hoặc công tác di chuyển liên tục' },
        { id: 'M25_Q3_NA', labelVi: 'Quỹ đạo khác / Không rõ' },
      ],
      chartPredicates: {
        M25_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        M25_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
        M25_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
        'M25_Q3_A', 'M25_Q3_B', 'M25_Q3_C', 'M25_Q3_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu từng gặp chấn thương thể thao, tiểu phẫu hoặc đau mỏi cơ xương khớp lặp lại, phía nào trên cơ thể dễ bị hơn?',
      options: [
        { id: 'M25_Q4_A', labelVi: 'Nghiêng rõ hơn về nửa người bên trái hoặc vùng đầu mặt' },
        { id: 'M25_Q4_B', labelVi: 'Nghiêng rõ hơn về nửa người bên phải' },
        { id: 'M25_Q4_NA', labelVi: 'Cân bằng hai bên / Chưa từng có tiểu phẫu hay chấn thương rõ' },
      ],
      chartPredicates: {
        M25_Q4_A: { op: 'menh_branch_parity', parity: 0 },
        M25_Q4_B: { op: 'menh_branch_parity', parity: 1 },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
        'M25_Q4_A', 'M25_Q4_B', 'M25_Q4_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Cột mốc sở hữu căn nhà, mảnh đất hoặc tài sản giá trị lớn đầu tiên đứng tên bạn gắn với tình huống nào?',
      options: [
        { id: 'M25_Q5_A', labelVi: 'Tự tích lũy mua tài sản đầu tiên trước tuổi 30 hoặc sau một thương vụ đột phá' },
        { id: 'M25_Q5_B', labelVi: 'Được gia đình hai bên hỗ trợ một phần vốn gốc hoặc kế thừa đất nền tảng' },
        { id: 'M25_Q5_C', labelVi: 'Tự vay ngân hàng trả góp từng bước sau tuổi 30 mới ổn định nơi an cư' },
        { id: 'M25_Q5_D', labelVi: 'Chưa đứng tên bất động sản riêng hoặc ưu tiên thuê nhà linh hoạt để dồn vốn đầu tư' },
        { id: 'M25_Q5_NA', labelVi: 'Không rõ / Tình huống khác' },
      ],
      chartPredicates: {
        M25_Q5_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Vũ Khúc', 'Thái Âm', 'Lộc Tồn'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
          ],
        },
        M25_Q5_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Khoa'] },
          ],
        },
        M25_Q5_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Đồng', 'Thiên Cơ', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Quyền'] },
          ],
        },
        M25_Q5_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
        'M25_Q5_A', 'M25_Q5_B', 'M25_Q5_C', 'M25_Q5_D', 'M25_Q5_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong giai đoạn 25–40 tuổi, trọng tâm đời sống định hình rõ nhất bản sắc trưởng thành của bạn nằm ở mảng nào?',
      options: [
        { id: 'M25_Q6_A', labelVi: 'Tự chủ hoàn toàn nhịp sống cá nhân, chiều sâu tinh thần và sức khỏe nội tại' },
        { id: 'M25_Q6_B', labelVi: 'Khẳng định vị trí quản lý, chuyên môn sâu và dấu ấn sự nghiệp' },
        { id: 'M25_Q6_C', labelVi: 'Mở rộng kinh doanh, đầu tư tích sản và dịch chuyển kết nối thị trường bên ngoài' },
        { id: 'M25_Q6_D', labelVi: 'Gây dựng hôn nhân bền chặt và ưu tiên thời gian cho tổ ấm nhỏ' },
        { id: 'M25_Q6_NA', labelVi: 'Cân bằng nhiều mảng đồng đều' },
      ],
      chartPredicates: {
        M25_Q6_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        M25_Q6_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        M25_Q6_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        M25_Q6_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 720_000, 100_000, [
        'M25_Q6_A', 'M25_Q6_B', 'M25_Q6_C', 'M25_Q6_D', 'M25_Q6_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi chịu áp lực công việc kéo dài ở tuổi 25–40, dấu hiệu tuần hoàn nào thường xuất hiện trước tiên?',
      options: [
        { id: 'M25_Q7_A', labelVi: 'Lạnh bàn chân, tiểu đêm nhẹ hoặc đau mỏi vùng thắt lưng dưới' },
        { id: 'M25_Q7_B', labelVi: 'Hồi hộp tim đập nhanh, khô nóng mắt hoặc tăng huyết áp nhẹ lúc căng thẳng' },
        { id: 'M25_Q7_OTH', labelVi: 'Không có hai biểu hiện tuần hoàn trên' },
        { id: 'M25_Q7_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        M25_Q7_A: { op: 'shichen_in', branches: [0] },
        M25_Q7_B: { op: 'shichen_in', branches: [6] },
        M25_Q7_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'M25_Q7_A', 'M25_Q7_B', 'M25_Q7_OTH', 'M25_Q7_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Sau những tuần tiếp khách hoặc ăn tối muộn, cơ địa tiêu hóa – giấc ngủ của bạn phản ứng ra sao?',
      options: [
        { id: 'M25_Q8_A', labelVi: 'Dễ tỉnh giấc đột ngột tầm 1h–3h sáng kèm cảm giác đắng miệng hoặc nặng hạ sườn' },
        { id: 'M25_Q8_B', labelVi: 'Dễ trào ngược, đầy hơi chướng bụng rõ rệt vào đầu giờ chiều sau ăn trưa' },
        { id: 'M25_Q8_OTH', labelVi: 'Ăn ngủ bình thường ít phản ứng đặc thù' },
        { id: 'M25_Q8_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        M25_Q8_A: { op: 'shichen_in', branches: [1] },
        M25_Q8_B: { op: 'shichen_in', branches: [7] },
        M25_Q8_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'M25_Q8_A', 'M25_Q8_B', 'M25_Q8_OTH', 'M25_Q8_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi giao mùa thu – đông hoặc làm việc lâu trong phòng máy lạnh, cơ thể bạn hay gặp dấu hiệu nào hơn?',
      options: [
        { id: 'M25_Q9_A', labelVi: 'Ho khan, khò khè nhẹ hoặc thức giấc vì khó thở mũi vào lúc sáng sớm (3h–5h)' },
        { id: 'M25_Q9_B', labelVi: 'Căng tức bắp chân, khát nước nhiều hoặc mỏi vùng cổ gáy cuối chiều' },
        { id: 'M25_Q9_OTH', labelVi: 'Không gặp hai dấu hiệu này' },
        { id: 'M25_Q9_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        M25_Q9_A: { op: 'shichen_in', branches: [2] },
        M25_Q9_B: { op: 'shichen_in', branches: [8] },
        M25_Q9_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'M25_Q9_A', 'M25_Q9_B', 'M25_Q9_OTH', 'M25_Q9_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Về độ nhạy cảm đường ruột và mũi họng trong nhịp sinh hoạt hằng ngày tuổi 25–40:',
      options: [
        { id: 'M25_Q10_A', labelVi: 'Đường ruột nhạy cảm với cà phê sữa hoặc đồ lạnh ngay sáng sớm (5h–7h)' },
        { id: 'M25_Q10_B', labelVi: 'Dễ viêm mũi dị ứng, rát họng hoặc hắt hơi khi ra gió chiều tối' },
        { id: 'M25_Q10_OTH', labelVi: 'Không nhạy cảm ở cả hai tình huống trên' },
        { id: 'M25_Q10_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        M25_Q10_A: { op: 'shichen_in', branches: [3] },
        M25_Q10_B: { op: 'shichen_in', branches: [9] },
        M25_Q10_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'M25_Q10_A', 'M25_Q10_B', 'M25_Q10_OTH', 'M25_Q10_NA'),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Đối chiếu ký ức cha mẹ hoặc giấy tờ hộ tịch cũ, giờ bạn chào đời có rơi vào một trong hai khung sau không?',
      options: [
        { id: 'M25_Q11_A', labelVi: 'Khung đầu giờ hành chính buổi sáng khi phố xá đã đông (7h–9h)' },
        { id: 'M25_Q11_B', labelVi: 'Khung buổi tối sau bữa cơm khi gia đình xem thời sự nghỉ ngơi (19h–21h)' },
        { id: 'M25_Q11_OTH', labelVi: 'Rơi vào khung giờ khác ngoài hai khoảng trên' },
        { id: 'M25_Q11_NA', labelVi: 'Không còn giấy tờ hay ký ức về giờ sinh' },
      ],
      chartPredicates: {
        M25_Q11_A: { op: 'shichen_in', branches: [4] },
        M25_Q11_B: { op: 'shichen_in', branches: [10] },
        M25_Q11_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'M25_Q11_A', 'M25_Q11_B', 'M25_Q11_OTH', 'M25_Q11_NA'),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Thực tế đời sống hôn nhân và thời điểm lập gia đình của bạn trong giai đoạn 25–40 tuổi khớp với mẫu nào nhất?',
      options: [
        { id: 'M25_Q12_A', labelVi: 'Kết hôn muộn sau tuổi 29, hoặc từng có thử thách/biến động lớn trong quan hệ tình cảm' },
        { id: 'M25_Q12_B', labelVi: 'Lập gia đình khá thuận lợi, bạn đời hỗ trợ tốt công việc và kinh tế gia đình' },
        { id: 'M25_Q12_OTH', labelVi: 'Độc thân chủ động hoặc diễn tiến bình hòa không nổi trội hai cực trên' },
        { id: 'M25_Q12_NA', labelVi: 'Không muốn cung cấp / Không rõ' },
      ],
      chartPredicates: {
        M25_Q12_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Cô Thần'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
        M25_Q12_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Tướng', 'Tả Phụ'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        M25_Q12_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'M25_Q12_A', 'M25_Q12_B', 'M25_Q12_OTH', 'M25_Q12_NA'),
    },

    // ── Q13..Q24: Expanded 25–40 Deepening Questions (8 ChartIR + 4 Shichen) ──
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Trong lộ trình công việc từ 25 đến 40 tuổi, vị trí thực tế mang lại dấu ấn lớn nhất cho bạn thuộc nhóm nào?',
      options: [
        { id: 'M25_Q13_A', labelVi: 'Quản lý đội ngũ, điều hành vận hành cơ quan hoặc đảm nhận chức danh quản trị chính thức' },
        { id: 'M25_Q13_B', labelVi: 'Chuyên gia kỹ thuật, nghiên cứu hoạch định, giáo dục – y tế hoặc tài chính kế toán sâu' },
        { id: 'M25_Q13_C', labelVi: 'Mở hướng kinh doanh mới, tái cấu trúc dự án hoặc từng rẽ ngoặt mạnh sang lĩnh vực khác' },
        { id: 'M25_Q13_D', labelVi: 'Truyền thông, đàm phán thương mại, tư vấn pháp lý hoặc dịch vụ sáng tạo – văn hóa' },
        { id: 'M25_Q13_NA', labelVi: 'Công việc ổn định bình đều chưa phân tách rõ nhóm nào' },
      ],
      chartPredicates: {
        M25_Q13_A: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        M25_Q13_B: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        M25_Q13_C: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        M25_Q13_D: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'M25_Q13_A', 'M25_Q13_B', 'M25_Q13_C', 'M25_Q13_D', 'M25_Q13_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Cơ cấu thu nhập chính của bạn trong giai đoạn 25–40 tuổi chủ yếu dựa vào mô hình nào?',
      options: [
        { id: 'M25_Q14_A', labelVi: 'Lương chuyên môn quản lý, phụ cấp chức vụ hoặc công chức ổn định' },
        { id: 'M25_Q14_B', labelVi: 'Hoa hồng kinh doanh, tự mở doanh nghiệp hoặc thương mại tự do' },
        { id: 'M25_Q14_C', labelVi: 'Tư vấn chuyên gia, giảng dạy, bản quyền tri thức hoặc thiết kế sáng tạo' },
        { id: 'M25_Q14_D', labelVi: 'Kết hợp lương chính với đầu tư tài sản, bất động sản hoặc chứng khoán' },
        { id: 'M25_Q14_NA', labelVi: 'Thu nhập đa dạng thay đổi liên tục' },
      ],
      chartPredicates: {
        M25_Q14_A: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        M25_Q14_B: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Vũ Khúc', 'Tham Lang', 'Thất Sát', 'Phá Quân'] },
        M25_Q14_C: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Cơ', 'Cự Môn', 'Văn Xương', 'Văn Khúc'] },
        M25_Q14_D: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thái Âm', 'Thái Dương', 'Lộc Tồn', 'Thiên Mã'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'M25_Q14_A', 'M25_Q14_B', 'M25_Q14_C', 'M25_Q14_D', 'M25_Q14_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Trong những bước ngoặt đổi việc hoặc thăng chức từ 25 đến 40 tuổi, động lực chính dẫn đến thay đổi thường là gì?',
      options: [
        { id: 'M25_Q15_A', labelVi: 'Chủ động lập kế hoạch từ trước và tự xoay chuyển theo nguyên tắc cá nhân' },
        { id: 'M25_Q15_B', labelVi: 'Nương theo lời mời của sếp cũ, đối tác bên ngoài hoặc bối cảnh thị trường chuyển dịch' },
        { id: 'M25_Q15_NA', labelVi: 'Cả hai yếu tố ngang nhau' },
      ],
      chartPredicates: {
        M25_Q15_A: { op: 'menh_vo_chinh_dieu', expected: false },
        M25_Q15_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'M25_Q15_A', 'M25_Q15_B', 'M25_Q15_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo thông tin từ gia đình về buổi sinh của bạn, ánh sáng ngoài trời lúc đó thuộc khung nào?',
      options: [
        { id: 'M25_Q16_A', labelVi: 'Tối muộn tới nửa đêm rạng sáng (tầm 21h đến 3h)' },
        { id: 'M25_Q16_B', labelVi: 'Rạng sáng tới giữa buổi sáng (tầm 3h đến 9h)' },
        { id: 'M25_Q16_C', labelVi: 'Gần trưa tới đầu buổi chiều (tầm 9h đến 15h)' },
        { id: 'M25_Q16_D', labelVi: 'Chiều muộn tới đầu buổi tối (tầm 15h đến 21h)' },
        { id: 'M25_Q16_NA', labelVi: 'Gia đình không nhớ rõ ánh sáng trời lúc sinh' },
      ],
      chartPredicates: {
        M25_Q16_A: { op: 'shichen_in', branches: [11, 0, 1] },
        M25_Q16_B: { op: 'shichen_in', branches: [2, 3, 4] },
        M25_Q16_C: { op: 'shichen_in', branches: [5, 6, 7] },
        M25_Q16_D: { op: 'shichen_in', branches: [8, 9, 10] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 750_000, 70_000, [
        'M25_Q16_A', 'M25_Q16_B', 'M25_Q16_C', 'M25_Q16_D', 'M25_Q16_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Về chuyện con cái (hoặc kế hoạch sinh con) trong độ tuổi 25–40, thực tế gia đình bạn giống tình huống nào nhất?',
      options: [
        { id: 'M25_Q17_A', labelVi: 'Đã có từ hai con trở lên khá thuận lợi, gia đình rộn ràng' },
        { id: 'M25_Q17_B', labelVi: 'Có một con nhỏ và dành nhiều tâm sức đầu tư giáo dục bài bản' },
        { id: 'M25_Q17_C', labelVi: 'Chủ động sinh con muộn sau tuổi 30 hoặc từng cần hỗ trợ y tế mới có tin vui' },
        { id: 'M25_Q17_D', labelVi: 'Chưa có con trong giai đoạn này để tập trung sự nghiệp và tích lũy' },
        { id: 'M25_Q17_NA', labelVi: 'Không áp dụng / Chưa muốn chia sẻ' },
      ],
      chartPredicates: {
        M25_Q17_A: { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thiên Đồng', 'Thái Âm', 'Thiên Phủ', 'Thái Dương'] },
        M25_Q17_B: { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Tử Vi', 'Thiên Tướng', 'Văn Xương', 'Thiên Lương'] },
        M25_Q17_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Vũ Khúc', 'Thất Sát', 'Cô Thần'] },
            { op: 'palace_has_tuan_triet', palace: 'Tử Tức' },
          ],
        },
        M25_Q17_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Tử Tức', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 690_000, 100_000, [
        'M25_Q17_A', 'M25_Q17_B', 'M25_Q17_C', 'M25_Q17_D', 'M25_Q17_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong môi trường công việc tuổi 25–40, trải nghiệm hợp tác với đồng nghiệp và đối tác của bạn thường gặp mẫu nào?',
      options: [
        { id: 'M25_Q18_A', labelVi: 'Có cộng sự hoặc cấp dưới trung thành gắn bó nhiều năm hỗ trợ vận hành rất tốt' },
        { id: 'M25_Q18_B', labelVi: 'Từng một lần hao tổn tiền bạc hoặc công sức do đối tác, bạn bè thất hứa' },
        { id: 'M25_Q18_C', labelVi: 'Làm việc độc lập theo chuẩn hợp đồng rõ ràng, ít vướng ân oán công sở' },
        { id: 'M25_Q18_NA', labelVi: 'Chưa có trải nghiệm nổi bật nào' },
      ],
      chartPredicates: {
        M25_Q18_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        M25_Q18_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Địa Kiếp', 'Kình Dương', 'Cự Môn'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Kỵ'] },
          ],
        },
        M25_Q18_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'M25_Q18_A', 'M25_Q18_B', 'M25_Q18_C', 'M25_Q18_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong giai đoạn lập nghiệp và xây dựng gia đình (25–40 tuổi), mối quan hệ thực tế giữa bạn với cha mẹ thuộc mẫu nào?',
      options: [
        { id: 'M25_Q19_A', labelVi: 'Cha mẹ khỏe mạnh, thường xuyên nâng đỡ tinh thần hoặc hỗ trợ nguồn lực khi bạn lập nghiệp' },
        { id: 'M25_Q19_B', labelVi: 'Khác biệt quan điểm rõ với cha mẹ, sống xa cách sớm hoặc sớm phải gánh lo sức khỏe cho song thân' },
        { id: 'M25_Q19_C', labelVi: 'Quan hệ với cha mẹ bình hòa, tôn trọng độc lập và thăm hỏi đều đặn' },
        { id: 'M25_Q19_NA', labelVi: 'Không rõ / Không tiện chia sẻ' },
      ],
      chartPredicates: {
        M25_Q19_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thái Dương', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        M25_Q19_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phụ Mẫu' },
          ],
        },
        M25_Q19_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'M25_Q19_A', 'M25_Q19_B', 'M25_Q19_C', 'M25_Q19_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong các đợt khám sức khỏe tổng quát định kỳ gần đây, chỉ số nào bác sĩ từng lưu ý bạn theo dõi nhất?',
      options: [
        { id: 'M25_Q20_A', labelVi: 'Mỡ máu, men gan, đường huyết hoặc cân nặng chuyển hóa' },
        { id: 'M25_Q20_B', labelVi: 'Dạ dày, trào ngược thực quản hoặc đại tràng kích thích' },
        { id: 'M25_Q20_C', labelVi: 'Thoái hóa đốt sống cổ, thắt lưng hoặc thị lực mắt' },
        { id: 'M25_Q20_D', labelVi: 'Huyết áp dao động, rối loạn giấc ngủ hoặc tuyến giáp' },
        { id: 'M25_Q20_NA', labelVi: 'Các chỉ số tổng quát đều trong ngưỡng chuẩn' },
      ],
      chartPredicates: {
        M25_Q20_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tham Lang', 'Thiên Đồng', 'Liêm Trinh', 'Lộc Tồn'] },
        M25_Q20_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Cự Môn', 'Thiên Lương'] },
        M25_Q20_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Thiên Cơ', 'Kình Dương'] },
        M25_Q20_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Thái Âm', 'Phá Quân', 'Hỏa Tinh'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ADJ_PAIRS_4, 690_000, 100_000, [
        'M25_Q20_A', 'M25_Q20_B', 'M25_Q20_C', 'M25_Q20_D', 'M25_Q20_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu đối chiếu giữa nửa đầu ngày (sau 23h đêm đến trước 11h trưa) và nửa sau ngày (11h trưa đến 23h đêm), bạn sinh vào nửa nào?',
      options: [
        { id: 'M25_Q21_A', labelVi: 'Sinh trong nửa đầu ngày (từ sau 23h đêm đến trước 11h trưa)' },
        { id: 'M25_Q21_B', labelVi: 'Sinh trong nửa sau ngày (từ 11h trưa đến trước 23h đêm)' },
        { id: 'M25_Q21_NA', labelVi: 'Không nhớ sinh vào nửa đầu hay nửa sau ngày' },
      ],
      chartPredicates: {
        M25_Q21_A: { op: 'shichen_in', branches: [0, 1, 2, 3, 4, 5] },
        M25_Q21_B: { op: 'shichen_in', branches: [6, 7, 8, 9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_HALF_DAY, 800_000, 100_000, [
        'M25_Q21_A', 'M25_Q21_B', 'M25_Q21_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo lời kể về thời khắc bạn ra đời, nhịp sinh hoạt quen thuộc nào của gia đình diễn ra ngay lúc đó?',
      options: [
        { id: 'M25_Q22_A', labelVi: 'Từ sau 1h sáng đến đầu bình minh (1h–7h): đêm vắng tới lúc người lớn dậy đi chợ sớm' },
        { id: 'M25_Q22_B', labelVi: 'Từ sáng đến hết buổi trưa (7h–13h): giờ làm việc buổi sáng tới lúc dọn cơm trưa' },
        { id: 'M25_Q22_C', labelVi: 'Từ đầu giờ chiều đến chiều tối (13h–19h): nắng chiều tới lúc tan sở và nấu cơm chiều' },
        { id: 'M25_Q22_D', labelVi: 'Từ buổi tối đến qua nửa đêm (19h–1h): sau bữa cơm tối, xem thời sự tới lúc ngủ đêm' },
        { id: 'M25_Q22_NA', labelVi: 'Không còn ai nhớ chi tiết mốc sinh hoạt lúc đó' },
      ],
      chartPredicates: {
        M25_Q22_A: { op: 'shichen_in', branches: [1, 2, 3] },
        M25_Q22_B: { op: 'shichen_in', branches: [4, 5, 6] },
        M25_Q22_C: { op: 'shichen_in', branches: [7, 8, 9] },
        M25_Q22_D: { op: 'shichen_in', branches: [10, 11, 0] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_CLOCK_SHIFT1, 740_000, 80_000, [
        'M25_Q22_A', 'M25_Q22_B', 'M25_Q22_C', 'M25_Q22_D', 'M25_Q22_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Trong chặng sự nghiệp 25–40 tuổi, tần suất đi công tác xa hoặc giao dịch đối ngoại ngoài tỉnh/quốc tế của bạn thế nào?',
      options: [
        { id: 'M25_Q23_A', labelVi: 'Thường xuyên đi công tác xa, mở rộng khách hàng ngoài địa phương hoặc làm việc xuyên quốc gia' },
        { id: 'M25_Q23_B', labelVi: 'Chủ yếu làm việc ổn định tại một văn phòng/địa phương cố định, rất ít đi công tác xa' },
        { id: 'M25_Q23_NA', labelVi: 'Mức độ trung bình tùy từng năm' },
      ],
      chartPredicates: {
        M25_Q23_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thất Sát', 'Phá Quân'] },
            { op: 'palace_has_sihua', palace: 'Thiên Di', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        M25_Q23_B: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'M25_Q23_A', 'M25_Q23_B', 'M25_Q23_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong ngày làm việc bình thường ở tuổi 25–40, cơ thể bạn có xuất hiện dấu hiệu đặc thù nào vào khung 9h–11h sáng hoặc 21h–23h tối không?',
      options: [
        { id: 'M25_Q24_A', labelVi: 'Khung 9h–11h sáng dễ hụt năng lượng, nặng mí mắt hoặc cần ăn nhẹ trước bữa trưa nếu làm việc trí óc căng' },
        { id: 'M25_Q24_B', labelVi: 'Khung 21h–23h tối thường nóng bừng nhẹ hoặc đầu óc tỉnh ráo, khó đi vào giấc ngủ sâu sớm' },
        { id: 'M25_Q24_OTH', labelVi: 'Không xuất hiện dấu hiệu rõ rệt vào hai khung 9h–11h và 21h–23h' },
        { id: 'M25_Q24_NA', labelVi: 'Không rõ / Năng lượng ổn định suốt ngày' },
      ],
      chartPredicates: {
        M25_Q24_A: { op: 'shichen_in', branches: [5] },
        M25_Q24_B: { op: 'shichen_in', branches: [11] },
        M25_Q24_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'M25_Q24_A', 'M25_Q24_B', 'M25_Q24_OTH', 'M25_Q24_NA'),
    },
  ],
};
