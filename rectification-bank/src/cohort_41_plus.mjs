/**
 * Cohort 4: 41_PLUS (minAge: 41, maxAge: 120) — 24 Objective Anti-Barnum Questions
 * (14 ChartIR-driven + 10 Shichen/Circadian-driven; 0% Địa Chi leakage)
 * Covers midlife consolidation, senior career, children grown, assets & health longevity (>40 tier).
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

export const COHORT_41_PLUS = {
  ageCohort: '41_PLUS',
  minAge: 41,
  maxAge: 120,
  prefix: 'RB-41P',
  questions: [
    // ── Q01..Q12: Core Orthogonal & Opposite-Axis Questions (6 Shichen + 6 ChartIR) ──
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Ở độ tuổi sau 40, nhịp sinh học giấc ngủ và sự tỉnh táo hằng ngày của bạn nghiêng rõ nhất về khung nào?',
      options: [
        { id: 'S41_Q1_A', labelVi: 'Thường tỉnh giấc sớm giữa đêm về rạng sáng, khó ngủ liền mạch tới sáng' },
        { id: 'S41_Q1_B', labelVi: 'Dậy sớm tự nhiên trước 6h và thấy khoan khoái minh mẫn nhất buổi sáng' },
        { id: 'S41_Q1_C', labelVi: 'Cần giấc nghỉ trưa ngắn, tỉnh táo và làm việc tốt vào buổi chiều' },
        { id: 'S41_Q1_D', labelVi: 'Buổi sáng chậm khởi động, đầu óc sắc sảo hơn từ chiều tối trở đi' },
        { id: 'S41_Q1_NA', labelVi: 'Giấc ngủ ổn định đều, không thiên lệch khung nào' },
      ],
      chartPredicates: {
        S41_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
        S41_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
        S41_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
        S41_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
        'S41_Q1_A', 'S41_Q1_B', 'S41_Q1_C', 'S41_Q1_D', 'S41_Q1_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Nhìn suốt chặng đời trung niên, mối liên kết thực tế giữa bạn và anh chị em ruột khớp với bức tranh nào nhất?',
      options: [
        { id: 'S41_Q2_A', labelVi: 'Là con một hoặc người tự gánh phần lớn việc hương khói, chăm lo song thân độc lập' },
        { id: 'S41_Q2_B', labelVi: 'Anh chị em sống xa nhau hoặc tách bạch kinh tế hoàn toàn suốt nhiều thập kỷ' },
        { id: 'S41_Q2_C', labelVi: 'Là người giữ vai trò trưởng tộc/điều phối chính khi đại gia đình có việc lớn' },
        { id: 'S41_Q2_D', labelVi: 'Anh chị em thuận hòa nâng đỡ nhau qua nhiều biến cố kinh tế và gia đình' },
        { id: 'S41_Q2_NA', labelVi: 'Không thuộc các mẫu nổi bật trên' },
      ],
      chartPredicates: {
        S41_Q2_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        S41_Q2_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        S41_Q2_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        S41_Q2_D: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [3] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
        'S41_Q2_A', 'S41_Q2_B', 'S41_Q2_C', 'S41_Q2_D', 'S41_Q2_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Tổng kết quãng đường lập nghiệp hơn 20 năm qua, bản đồ địa lý sống và làm việc của bạn thuộc kiểu nào?',
      options: [
        { id: 'S41_Q3_A', labelVi: 'Giữ một trục nghề nghiệp chính xuyên suốt với 1–2 dấu mốc thăng tiến định hình tên tuổi' },
        { id: 'S41_Q3_B', labelVi: 'Gắn bó trọn vẹn tại quê hương hoặc một thành phố cố định, hầu như không chuyển vùng' },
        { id: 'S41_Q3_C', labelVi: 'Rời quê lập nghiệp phương xa, từng nhiều lần chuyển tỉnh hoặc công tác xuyên vùng' },
        { id: 'S41_Q3_NA', labelVi: 'Diễn biến đan xen / Không rõ một kiểu chính' },
      ],
      chartPredicates: {
        S41_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        S41_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
        S41_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
        'S41_Q3_A', 'S41_Q3_B', 'S41_Q3_C', 'S41_Q3_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu từng trải qua phẫu thuật, vết sẹo lưu niệm hoặc đau nhức khớp mạn tính, vị trí dễ thấy nhất nằm ở phía nào?',
      options: [
        { id: 'S41_Q4_A', labelVi: 'Tập trung rõ hơn ở nửa người bên trái hoặc vùng đầu mặt' },
        { id: 'S41_Q4_B', labelVi: 'Tập trung rõ hơn ở nửa người bên phải' },
        { id: 'S41_Q4_NA', labelVi: 'Không có sẹo phẫu thuật hay lệch đau rõ hai bên' },
      ],
      chartPredicates: {
        S41_Q4_A: { op: 'menh_branch_parity', parity: 0 },
        S41_Q4_B: { op: 'menh_branch_parity', parity: 1 },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
        'S41_Q4_A', 'S41_Q4_B', 'S41_Q4_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Giai đoạn bứt phá mạnh nhất về tích lũy nhà đất và tài sản dài hạn trong cuộc đời bạn diễn ra theo nhịp nào?',
      options: [
        { id: 'S41_Q5_A', labelVi: 'Tích lũy vững từ khá sớm trước tuổi 35 và tiếp tục mở rộng danh mục bất động sản' },
        { id: 'S41_Q5_B', labelVi: 'Có nền tảng gia sản cha mẹ hỗ trợ ban đầu rồi bồi đắp thêm ở trung vận' },
        { id: 'S41_Q5_C', labelVi: 'Tiền vận vất vả, chỉ thực sự vững nhà cửa và tích sản rõ rệt sau tuổi 38–40' },
        { id: 'S41_Q5_D', labelVi: 'Từng trải qua một đợt biến động lớn mất hoặc phải bán tài sản rồi mới gây dựng lại' },
        { id: 'S41_Q5_NA', labelVi: 'Tài sản biến chuyển bình đều không có mốc gãy rõ' },
      ],
      chartPredicates: {
        S41_Q5_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thái Âm', 'Vũ Khúc', 'Lộc Tồn'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
          ],
        },
        S41_Q5_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Khoa'] },
          ],
        },
        S41_Q5_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Đồng', 'Tham Lang', 'Thiên Tướng'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
        S41_Q5_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
        'S41_Q5_A', 'S41_Q5_B', 'S41_Q5_C', 'S41_Q5_D', 'S41_Q5_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Từ ngưỡng trung niên trở đi, trụ cột nào thực tế chi phối lớn nhất sự an yên và quyết định của bạn?',
      options: [
        { id: 'S41_Q6_A', labelVi: 'Đời sống tinh thần tự tại, sức khỏe dưỡng sinh và triết lý sống riêng' },
        { id: 'S41_Q6_B', labelVi: 'Uy tín nghề nghiệp, vai trò dẫn dắt tổ chức hoặc cố vấn chuyên môn' },
        { id: 'S41_Q6_C', labelVi: 'Quản trị tài sản đầu tư, giao thương đối ngoại hoặc đi lại giữa nhiều nơi' },
        { id: 'S41_Q6_D', labelVi: 'Sự hòa thuận của bạn đời và đời sống quây quần bên gia đình nhỏ' },
        { id: 'S41_Q6_NA', labelVi: 'Hài hòa đều các phương diện' },
      ],
      chartPredicates: {
        S41_Q6_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        S41_Q6_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        S41_Q6_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        S41_Q6_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 720_000, 100_000, [
        'S41_Q6_A', 'S41_Q6_B', 'S41_Q6_C', 'S41_Q6_D', 'S41_Q6_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Ở độ tuổi trên 40, hệ cơ quan nào đòi hỏi bạn theo dõi huyết áp hoặc giữ ấm thường xuyên hơn?',
      options: [
        { id: 'S41_Q7_A', labelVi: 'Thường lạnh bàn chân ban đêm, tiểu đêm hoặc ê mỏi vùng thắt lưng' },
        { id: 'S41_Q7_B', labelVi: 'Huyết áp dao động tăng khi mệt, tim đập nhanh hoặc khô mờ mắt' },
        { id: 'S41_Q7_OTH', labelVi: 'Không gặp hai nhóm biểu hiện này' },
        { id: 'S41_Q7_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        S41_Q7_A: { op: 'shichen_in', branches: [0] },
        S41_Q7_B: { op: 'shichen_in', branches: [6] },
        S41_Q7_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'S41_Q7_A', 'S41_Q7_B', 'S41_Q7_OTH', 'S41_Q7_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi dùng bữa tối thịnh soạn hoặc ngủ không đủ giấc ở tuổi trung niên, cơ thể hay báo hiệu thế nào?',
      options: [
        { id: 'S41_Q8_A', labelVi: 'Tỉnh giấc đều đặn khoảng 1h–3h sáng kèm khô đắng miệng hoặc tức sườn phải' },
        { id: 'S41_Q8_B', labelVi: 'Chậm tiêu, đầy hơi nặng bụng rõ vào đầu giờ chiều sau bữa trưa' },
        { id: 'S41_Q8_OTH', labelVi: 'Tiêu hóa và giấc ngủ đều bình ổn' },
        { id: 'S41_Q8_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        S41_Q8_A: { op: 'shichen_in', branches: [1] },
        S41_Q8_B: { op: 'shichen_in', branches: [7] },
        S41_Q8_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'S41_Q8_A', 'S41_Q8_B', 'S41_Q8_OTH', 'S41_Q8_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Mỗi khi gió mùa lạnh tràn về hoặc thời tiết hanh khô ở tuổi sau 40, biểu hiện nào rõ hơn ở bạn?',
      options: [
        { id: 'S41_Q9_A', labelVi: 'Ho khan, rát phế quản hoặc thức giấc nghẹt mũi vào lúc 3h–5h sáng' },
        { id: 'S41_Q9_B', labelVi: 'Đau mỏi khớp gối – bắp chân hoặc khô miệng khát nước về cuối chiều' },
        { id: 'S41_Q9_OTH', labelVi: 'Không gặp hai nhóm biểu hiện này' },
        { id: 'S41_Q9_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        S41_Q9_A: { op: 'shichen_in', branches: [2] },
        S41_Q9_B: { op: 'shichen_in', branches: [8] },
        S41_Q9_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'S41_Q9_A', 'S41_Q9_B', 'S41_Q9_OTH', 'S41_Q9_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Về phản ứng đường tiêu hóa và xoang mũi họng lâu năm của bạn:',
      options: [
        { id: 'S41_Q10_A', labelVi: 'Đường ruột nhạy cảm ngay sáng sớm (5h–7h) nếu ăn đồ lạnh tối hôm trước' },
        { id: 'S41_Q10_B', labelVi: 'Viêm xoang, đau đầu vùng trán hoặc khô họng mỗi khi gió lạnh chiều tối' },
        { id: 'S41_Q10_OTH', labelVi: 'Không có cơ địa mẫn cảm như trên' },
        { id: 'S41_Q10_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        S41_Q10_A: { op: 'shichen_in', branches: [3] },
        S41_Q10_B: { op: 'shichen_in', branches: [9] },
        S41_Q10_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'S41_Q10_A', 'S41_Q10_B', 'S41_Q10_OTH', 'S41_Q10_NA'),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo gia phả, giấy khai sinh cũ hoặc lời kể bậc trưởng bối, thời khắc bạn chào đời có rơi vào một trong hai khung sau?',
      options: [
        { id: 'S41_Q11_A', labelVi: 'Buổi sáng khi mặt trời lên rõ, mọi người ra đồng hoặc đến sở làm (7h–9h)' },
        { id: 'S41_Q11_B', labelVi: 'Buổi tối sau bữa cơm chiều khi đèn nhà vừa sáng (19h–21h)' },
        { id: 'S41_Q11_OTH', labelVi: 'Sinh vào khung giờ khác trong ngày hoặc đêm' },
        { id: 'S41_Q11_NA', labelVi: 'Không còn tư liệu hay người nhớ khung giờ sinh' },
      ],
      chartPredicates: {
        S41_Q11_A: { op: 'shichen_in', branches: [4] },
        S41_Q11_B: { op: 'shichen_in', branches: [10] },
        S41_Q11_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'S41_Q11_A', 'S41_Q11_B', 'S41_Q11_OTH', 'S41_Q11_NA'),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Nhìn lại chặng đường con cái trưởng thành đến hiện tại, đặc điểm nào phản ánh đúng nhất tình hình gia đình bạn?',
      options: [
        { id: 'S41_Q12_A', labelVi: 'Con cái có cá tính độc lập mạnh, đi học hoặc lập nghiệp xa cha mẹ từ sớm' },
        { id: 'S41_Q12_B', labelVi: 'Con cái hiền hòa gắn bó, sống gần cha mẹ và thường xuyên sum họp đầm ấm' },
        { id: 'S41_Q12_OTH', labelVi: 'Không có con hoặc con còn nhỏ chưa tách khỏi gia đình' },
        { id: 'S41_Q12_NA', labelVi: 'Không muốn cung cấp / Không rõ' },
      ],
      chartPredicates: {
        S41_Q12_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thất Sát', 'Phá Quân', 'Thiên Mã', 'Vũ Khúc'] },
            { op: 'palace_has_tuan_triet', palace: 'Tử Tức' },
          ],
        },
        S41_Q12_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thiên Đồng', 'Thái Âm', 'Thiên Phủ', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Tử Tức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q12_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'S41_Q12_A', 'S41_Q12_B', 'S41_Q12_OTH', 'S41_Q12_NA'),
    },

    // ── Q13..Q24: Expanded >40 Deepening Questions (8 ChartIR + 4 Shichen) ──
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Nhìn lại lịch sử dòng tiền và quản lý tài chính cá nhân hơn 20 năm qua, đặc điểm thực tế nào đúng với bạn nhất?',
      options: [
        { id: 'S41_Q13_A', labelVi: 'Tích lũy đều đặn và giữ tiền rất chắc, ít khi rơi vào cảnh hụt dòng tiền đột ngột' },
        { id: 'S41_Q13_B', labelVi: 'Nguồn thu lớn đến từ chuyên môn sâu, kinh doanh bền bỉ hoặc bất động sản tích sản dài hạn' },
        { id: 'S41_Q13_C', labelVi: 'Tài chính từng lên xuống biên độ mạnh: có giai đoạn kiếm rất nhanh nhưng cũng từng hao hụt lớn' },
        { id: 'S41_Q13_D', labelVi: 'Dòng tiền xoay vòng liên tục qua nhiều nguồn phụ, hợp tác môi giới hoặc đầu tư đa dạng' },
        { id: 'S41_Q13_NA', labelVi: 'Thu chi bình hòa không có đặc điểm nổi trội' },
      ],
      chartPredicates: {
        S41_Q13_A: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Phủ', 'Tử Vi', 'Thiên Tướng', 'Lộc Tồn'] },
        S41_Q13_B: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Vũ Khúc', 'Thái Âm', 'Thái Dương', 'Thiên Lương'] },
        S41_Q13_C: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Phá Quân', 'Thất Sát', 'Địa Không', 'Địa Kiếp'] },
        S41_Q13_D: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Cơ', 'Cự Môn', 'Tham Lang', 'Thiên Đồng'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'S41_Q13_A', 'S41_Q13_B', 'S41_Q13_C', 'S41_Q13_D', 'S41_Q13_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Nhìn lại toàn bộ quá trình sự nghiệp từ tuổi 25 đến sau 40, dấu ấn lớn nhất của bạn gắn với lĩnh vực nào?',
      options: [
        { id: 'S41_Q14_A', labelVi: 'Quản trị cơ quan, điều hành tổ chức, hành chính hoặc giáo dục – y tế' },
        { id: 'S41_Q14_B', labelVi: 'Kinh doanh tự doanh, thương mại, tài chính hoặc đầu tư tài sản' },
        { id: 'S41_Q14_C', labelVi: 'Kỹ thuật chuyên sâu, xây dựng, sản xuất hoặc công nghệ thực chiến' },
        { id: 'S41_Q14_D', labelVi: 'Tư vấn, pháp lý, nghiên cứu học thuật, văn hóa hoặc dịch vụ sáng tạo' },
        { id: 'S41_Q14_NA', labelVi: 'Trải qua nhiều ngành khác nhau không cố định một mảng' },
      ],
      chartPredicates: {
        S41_Q14_A: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        S41_Q14_B: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Vũ Khúc', 'Thái Âm', 'Tham Lang', 'Lộc Tồn'] },
        S41_Q14_C: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thất Sát', 'Phá Quân', 'Liêm Trinh', 'Thiên Mã'] },
        S41_Q14_D: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Cự Môn', 'Thái Dương', 'Văn Xương'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'S41_Q14_A', 'S41_Q14_B', 'S41_Q14_C', 'S41_Q14_D', 'S41_Q14_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi đứng trước các ngã rẽ lớn trong đời (đổi nghề, lập nghiệp, chọn nơi định cư), bạn thường xoay chuyển theo kiểu nào?',
      options: [
        { id: 'S41_Q15_A', labelVi: 'Kiên định một chủ trương tự vạch sẵn, ít thay đổi dù hoàn cảnh biến động' },
        { id: 'S41_Q15_B', labelVi: 'Uyển chuyển đổi hướng theo thời cuộc và cơ duyên từ môi trường bên ngoài' },
        { id: 'S41_Q15_NA', labelVi: 'Tùy từng giai đoạn không nghiêng hẳn một phía' },
      ],
      chartPredicates: {
        S41_Q15_A: { op: 'menh_vo_chinh_dieu', expected: false },
        S41_Q15_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'S41_Q15_A', 'S41_Q15_B', 'S41_Q15_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Nếu nhớ lại thông tin ánh sáng ngoài trời vào buổi bạn ra đời theo lời người nhà kể, khung nào chính xác nhất?',
      options: [
        { id: 'S41_Q16_A', labelVi: 'Đêm khuya trời tối hẳn (khoảng 21h đến 3h sáng)' },
        { id: 'S41_Q16_B', labelVi: 'Sáng sớm hửng đông đến buổi sáng (khoảng 3h đến 9h)' },
        { id: 'S41_Q16_C', labelVi: 'Nắng trưa tới đầu buổi chiều (khoảng 9h đến 15h)' },
        { id: 'S41_Q16_D', labelVi: 'Xế chiều tới tối sớm lên đèn (khoảng 15h đến 21h)' },
        { id: 'S41_Q16_NA', labelVi: 'Hoàn toàn không có thông tin ánh sáng trời lúc sinh' },
      ],
      chartPredicates: {
        S41_Q16_A: { op: 'shichen_in', branches: [11, 0, 1] },
        S41_Q16_B: { op: 'shichen_in', branches: [2, 3, 4] },
        S41_Q16_C: { op: 'shichen_in', branches: [5, 6, 7] },
        S41_Q16_D: { op: 'shichen_in', branches: [8, 9, 10] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 750_000, 70_000, [
        'S41_Q16_A', 'S41_Q16_B', 'S41_Q16_C', 'S41_Q16_D', 'S41_Q16_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Nhìn lại hành trình hôn nhân qua ngưỡng tuổi 40, diễn tiến thực tế của bạn thuộc trường hợp nào?',
      options: [
        { id: 'S41_Q17_A', labelVi: 'Chung thủy gắn bó một cuộc hôn nhân bền bỉ trên 15 năm, ít sóng gió lớn' },
        { id: 'S41_Q17_B', labelVi: 'Vợ chồng cùng hợp sức làm ăn hoặc bạn đời là hậu phương kinh tế vững vàng' },
        { id: 'S41_Q17_C', labelVi: 'Từng có giai đoạn xa cách địa lý dài hoặc trải qua biến cố chia ly, tái hôn' },
        { id: 'S41_Q17_D', labelVi: 'Kết hôn rất muộn sau tuổi 33 hoặc lựa chọn sống độc thân tự chủ lâu dài' },
        { id: 'S41_Q17_NA', labelVi: 'Không thuộc các nhóm trên / Không tiện chia sẻ' },
      ],
      chartPredicates: {
        S41_Q17_A: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng'] },
        S41_Q17_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thái Âm', 'Thái Dương', 'Lộc Tồn'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        S41_Q17_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Phá Quân', 'Thất Sát', 'Liêm Trinh', 'Thiên Mã'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
          ],
        },
        S41_Q17_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Cô Thần', 'Quả Tú', 'Vũ Khúc'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 690_000, 100_000, [
        'S41_Q17_A', 'S41_Q17_B', 'S41_Q17_C', 'S41_Q17_D', 'S41_Q17_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Về sức khỏe và sự trường thọ của song thân (cha mẹ), thực tế gia đình bạn khớp với trường hợp nào hơn?',
      options: [
        { id: 'S41_Q18_A', labelVi: 'Cả cha và mẹ đều khỏe mạnh, sống thọ trên 75 tuổi và ít bệnh nặng kéo dài' },
        { id: 'S41_Q18_B', labelVi: 'Từng có biến cố sức khỏe lớn của cha hoặc mẹ trước khi bạn bước sang tuổi 30' },
        { id: 'S41_Q18_C', labelVi: 'Cha mẹ sức khỏe ở mức trung bình, phát sinh bệnh tuổi già sau tuổi 65' },
        { id: 'S41_Q18_NA', labelVi: 'Không rõ / Không tiện chia sẻ' },
      ],
      chartPredicates: {
        S41_Q18_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Lương', 'Thiên Phủ', 'Tử Vi', 'Thiên Đồng'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q18_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Kỵ'] },
          ],
        },
        S41_Q18_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'S41_Q18_A', 'S41_Q18_B', 'S41_Q18_C', 'S41_Q18_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Nhìn lại mạng lưới bạn bè, đồng nghiệp và cộng sự gắn bó suốt chặng đời trung niên, thực tế nào đúng với bạn nhất?',
      options: [
        { id: 'S41_Q19_A', labelVi: 'Có đội ngũ cộng sự, học trò hoặc bạn bè tri kỷ tin cậy gắn bó và trợ lực bền bỉ nhiều năm' },
        { id: 'S41_Q19_B', labelVi: 'Từng chịu thiệt thòi rõ rệt do tin nhầm bạn bè – đối tác nên càng về sau càng thu hẹp giao du' },
        { id: 'S41_Q19_C', labelVi: 'Quan hệ xã giao lịch sự, rạch ròi lợi ích và ít phát sinh ân oán sâu' },
        { id: 'S41_Q19_NA', labelVi: 'Không rõ / Không có trải nghiệm nổi bật' },
      ],
      chartPredicates: {
        S41_Q19_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt', 'Thiên Phủ'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q19_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Kình Dương', 'Đà La', 'Địa Kiếp', 'Cự Môn'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Nô Bộc' },
          ],
        },
        S41_Q19_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'S41_Q19_A', 'S41_Q19_B', 'S41_Q19_C', 'S41_Q19_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong hồ sơ y tế giai đoạn sau tuổi 40, nhóm vấn đề sức khỏe mạn tính nào bạn cần quản lý định kỳ nhất?',
      options: [
        { id: 'S41_Q20_A', labelVi: 'Tim mạch, huyết áp hoặc thị lực đục thủy tinh thể – lão thị sớm' },
        { id: 'S41_Q20_B', labelVi: 'Đường huyết, mỡ máu, gan nhiễm mỡ hoặc chuyển hóa nội tiết' },
        { id: 'S41_Q20_C', labelVi: 'Xương khớp, thoái hóa cột sống hoặc bệnh lý hô hấp theo mùa' },
        { id: 'S41_Q20_D', labelVi: 'Dạ dày, đường ruột tiêu hóa hoặc rối loạn giấc ngủ thần kinh' },
        { id: 'S41_Q20_NA', labelVi: 'Chưa có bệnh lý mạn tính nào cần dùng thuốc đều' },
      ],
      chartPredicates: {
        S41_Q20_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh'] },
        S41_Q20_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Âm', 'Thiên Đồng', 'Tham Lang', 'Phá Quân'] },
        S41_Q20_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Kình Dương', 'Đà La'] },
        S41_Q20_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Cơ', 'Cự Môn'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ADJ_PAIRS_4, 690_000, 100_000, [
        'S41_Q20_A', 'S41_Q20_B', 'S41_Q20_C', 'S41_Q20_D', 'S41_Q20_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Theo thông tin còn lưu giữ trong gia đình, bạn chào đời thuộc nửa đầu ngày hay nửa sau ngày?',
      options: [
        { id: 'S41_Q21_A', labelVi: 'Thuộc nửa đầu ngày (từ sau 23h đêm đến trước 11h trưa)' },
        { id: 'S41_Q21_B', labelVi: 'Thuộc nửa sau ngày (từ 11h trưa đến trước 23h đêm)' },
        { id: 'S41_Q21_NA', labelVi: 'Không rõ sinh ban sáng hay ban chiều' },
      ],
      chartPredicates: {
        S41_Q21_A: { op: 'shichen_in', branches: [0, 1, 2, 3, 4, 5] },
        S41_Q21_B: { op: 'shichen_in', branches: [6, 7, 8, 9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_HALF_DAY, 800_000, 100_000, [
        'S41_Q21_A', 'S41_Q21_B', 'S41_Q21_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi nhắc chuyện ngày bạn ra đời, bậc trưởng bối trong nhà từng gắn với mốc sinh hoạt nào?',
      options: [
        { id: 'S41_Q22_A', labelVi: 'Sau nửa đêm tới sáng sớm gà gáy (1h–7h): trời tối lạnh tới lúc tinh mơ ra đồng, mở cửa' },
        { id: 'S41_Q22_B', labelVi: 'Buổi sáng tới hết trưa nắng đứng bóng (7h–13h): mọi người đang làm việc tới lúc nghỉ cơm trưa' },
        { id: 'S41_Q22_C', labelVi: 'Đầu giờ chiều tới chập tối lên đèn (13h–19h): qua giờ trưa tới lúc thu dọn, thổi cơm chiều' },
        { id: 'S41_Q22_D', labelVi: 'Buổi tối sau cơm đến quá nửa đêm (19h–1h): lúc gia đình quây quần buổi tối tới khuya vắng' },
        { id: 'S41_Q22_NA', labelVi: 'Không còn ký ức nào về bối cảnh lúc sinh' },
      ],
      chartPredicates: {
        S41_Q22_A: { op: 'shichen_in', branches: [1, 2, 3] },
        S41_Q22_B: { op: 'shichen_in', branches: [4, 5, 6] },
        S41_Q22_C: { op: 'shichen_in', branches: [7, 8, 9] },
        S41_Q22_D: { op: 'shichen_in', branches: [10, 11, 0] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_CLOCK_SHIFT1, 740_000, 80_000, [
        'S41_Q22_A', 'S41_Q22_B', 'S41_Q22_C', 'S41_Q22_D', 'S41_Q22_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Ở độ tuổi sau 40, đời sống cộng đồng, dòng họ và các hoạt động thiện nguyện – cố vấn ngoài gia đình của bạn nghiêng về hướng nào?',
      options: [
        { id: 'S41_Q23_A', labelVi: 'Tích cực tham gia sinh hoạt cộng đồng, hội đồng hương, thiện nguyện hoặc dẫn dắt thế hệ trẻ' },
        { id: 'S41_Q23_B', labelVi: 'Ưa không gian riêng yên tĩnh tại nhà, chỉ giao lưu sâu với vài người bạn tri kỷ lâu năm' },
        { id: 'S41_Q23_NA', labelVi: 'Tham gia ở mức vừa phải tùy dịp' },
      ],
      chartPredicates: {
        S41_Q23_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thái Dương', 'Thiên Đồng', 'Thiên Lương', 'Tả Phụ'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        S41_Q23_B: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'S41_Q23_A', 'S41_Q23_B', 'S41_Q23_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Ở tuổi trung niên khi giữ nhịp dưỡng sinh hằng ngày, bạn có nhận thấy rõ dấu hiệu cơ địa nào vào khung 9h–11h sáng hoặc 21h–23h tối không?',
      options: [
        { id: 'S41_Q24_A', labelVi: 'Khung 9h–11h sáng dễ thấy mỏi cơ, hơi thở ngắn hoặc cần nghỉ nhẹ – ăn phụ trước bữa trưa' },
        { id: 'S41_Q24_B', labelVi: 'Khung 21h–23h tối dễ tỉnh táo kéo dài, trằn trọc khó vào giấc sớm dù đã tắt đèn' },
        { id: 'S41_Q24_OTH', labelVi: 'Không gặp rõ hai biểu hiện vào khung 9h–11h và 21h–23h' },
        { id: 'S41_Q24_NA', labelVi: 'Không rõ / Nhịp sinh hoạt bình ổn' },
      ],
      chartPredicates: {
        S41_Q24_A: { op: 'shichen_in', branches: [5] },
        S41_Q24_B: { op: 'shichen_in', branches: [11] },
        S41_Q24_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'S41_Q24_A', 'S41_Q24_B', 'S41_Q24_OTH', 'S41_Q24_NA'),
    },
  ],
};
