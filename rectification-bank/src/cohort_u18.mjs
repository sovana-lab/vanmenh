/**
 * Cohort 1: U18 (minAge: 0, maxAge: 17) — 24 Objective Anti-Barnum Questions
 * (14 ChartIR-driven + 10 Shichen/Circadian-driven; 0% Địa Chi leakage)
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

export const COHORT_U18 = {
  ageCohort: 'U18',
  minAge: 0,
  maxAge: 17,
  prefix: 'RB-U18',
  questions: [
    // ── Q01..Q12: Core Orthogonal & Opposite-Axis Questions (6 Shichen + 6 ChartIR) ──
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong những năm đầu đời khi không bị ép giờ giấc, nhịp tỉnh táo tự nhiên nhất trong ngày của trẻ nghiêng về buổi nào?',
      options: [
        { id: 'U18_Q1_A', labelVi: 'Tỉnh táo hoặc hay thức giấc vào khoảng nửa đêm về rạng sáng' },
        { id: 'U18_Q1_B', labelVi: 'Dậy sớm tự nhiên và tỉnh táo nhất suốt buổi sáng' },
        { id: 'U18_Q1_C', labelVi: 'Hiếu động và tỉnh táo mạnh nhất từ trưa tới xế chiều' },
        { id: 'U18_Q1_D', labelVi: 'Tỉnh táo rõ nhất vào buổi chiều tối trước giờ ngủ đêm' },
        { id: 'U18_Q1_NA', labelVi: 'Không rõ / Nhịp thức ngủ thay đổi thất thường' },
      ],
      chartPredicates: {
        U18_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
        U18_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
        U18_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
        U18_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
        'U18_Q1_A', 'U18_Q1_B', 'U18_Q1_C', 'U18_Q1_D', 'U18_Q1_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Thứ bậc sinh và khoảng cách tuổi thực tế giữa trẻ với anh chị em ruột khớp với tình huống nào nhất?',
      options: [
        { id: 'U18_Q2_A', labelVi: 'Là con một hoặc con trưởng tự lập sớm nhất trong nhà' },
        { id: 'U18_Q2_B', labelVi: 'Có anh chị em ruột nhưng cách nhau từ 4 tuổi trở lên' },
        { id: 'U18_Q2_C', labelVi: 'Là anh/chị lớn sát tuổi (cách 1–3 năm) thường đứng ra nhường nhịn, dẫn dắt em' },
        { id: 'U18_Q2_D', labelVi: 'Gia đình có từ 3 anh chị em trở lên gần tuổi và quấn quýt hỗ trợ nhau' },
        { id: 'U18_Q2_NA', labelVi: 'Không rõ / Chưa thuộc các mẫu trên' },
      ],
      chartPredicates: {
        U18_Q2_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        U18_Q2_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        U18_Q2_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        U18_Q2_D: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [3] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
        'U18_Q2_A', 'U18_Q2_B', 'U18_Q2_C', 'U18_Q2_D', 'U18_Q2_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Trong 12 năm đầu đời, nơi ở và trường học của gia đình trẻ diễn ra theo xu hướng nào?',
      options: [
        { id: 'U18_Q3_A', labelVi: 'Ở ổn định tại một khu vực chính, chỉ có một bước ngoặt chuyển cấp hoặc đổi lớp rõ rệt' },
        { id: 'U18_Q3_B', labelVi: 'Gắn bó lâu dài tại nhà cũ hoặc nhà ông bà, hầu như không chuyển chỗ ở' },
        { id: 'U18_Q3_C', labelVi: 'Gia đình từng chuyển nhà, đổi quận/tỉnh hoặc đổi trường học ít nhất một lần' },
        { id: 'U18_Q3_NA', labelVi: 'Không rõ / Thông tin trung tính' },
      ],
      chartPredicates: {
        U18_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        U18_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
        U18_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
        'U18_Q3_A', 'U18_Q3_B', 'U18_Q3_C', 'U18_Q3_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu trẻ từng có vết sẹo nhỏ, vết bớt hoặc chấn thương nhẹ ngoài da, vị trí dễ thấy nhất nằm ở phía nào?',
      options: [
        { id: 'U18_Q4_A', labelVi: 'Nằm rõ hơn ở nửa người bên trái hoặc vùng trán – đầu mặt' },
        { id: 'U18_Q4_B', labelVi: 'Nằm rõ hơn ở nửa người bên phải' },
        { id: 'U18_Q4_NA', labelVi: 'Không có vết sẹo/bớt rõ hoặc cân bằng cả hai bên' },
      ],
      chartPredicates: {
        U18_Q4_A: { op: 'menh_branch_parity', parity: 0 },
        U18_Q4_B: { op: 'menh_branch_parity', parity: 1 },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
        'U18_Q4_A', 'U18_Q4_B', 'U18_Q4_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Trong giai đoạn trẻ chào đời và những năm đầu nuôi con, công việc chính của cha mẹ thuộc nhóm nào?',
      options: [
        { id: 'U18_Q5_A', labelVi: 'Cha mẹ làm nghề biến động cao, tự doanh hoặc thường xuyên đổi địa điểm công tác' },
        { id: 'U18_Q5_B', labelVi: 'Cha mẹ làm chuyên môn giáo dục, y tế, hành chính hoặc công chức ổn định lâu năm' },
        { id: 'U18_Q5_C', labelVi: 'Cha mẹ kinh doanh thương mại, kỹ thuật hoặc phải đi làm xa nhà thường xuyên' },
        { id: 'U18_Q5_D', labelVi: 'Cha mẹ làm nghề gắn với chăm sóc, nghệ thuật, nội trợ hoặc được họ hàng nâng đỡ sát sao' },
        { id: 'U18_Q5_NA', labelVi: 'Không rõ bối cảnh công việc của cha mẹ' },
      ],
      chartPredicates: {
        U18_Q5_A: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Thiên Mã'] },
        U18_Q5_B: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thiên Tướng', 'Văn Xương'] },
        U18_Q5_C: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Vũ Khúc', 'Thái Dương', 'Cự Môn', 'Lộc Tồn'] },
        U18_Q5_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thái Âm', 'Thiên Đồng', 'Tả Phụ', 'Hữu Bật'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
        'U18_Q5_A', 'U18_Q5_B', 'U18_Q5_C', 'U18_Q5_D', 'U18_Q5_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong 3 năm đầu đời, ai là người trực tiếp chăm sóc giấc ngủ và bữa ăn hằng ngày cho trẻ nhiều nhất?',
      options: [
        { id: 'U18_Q6_A', labelVi: 'Chính tay mẹ chăm sát sao cả ngày lẫn đêm, ít gửi người khác' },
        { id: 'U18_Q6_B', labelVi: 'Ông bà hoặc người thân bên nội hỗ trợ trông nom thường xuyên' },
        { id: 'U18_Q6_C', labelVi: 'Ông bà hoặc người thân bên ngoại đỡ đần chăm sóc nhiều nhất' },
        { id: 'U18_Q6_D', labelVi: 'Đi nhà trẻ sớm hoặc có bảo mẫu chuyên trách hỗ trợ chăm sóc' },
        { id: 'U18_Q6_NA', labelVi: 'Không thuộc các trường hợp riêng biệt trên' },
      ],
      chartPredicates: {
        U18_Q6_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng'] },
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Lộc'] },
          ],
        },
        U18_Q6_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương'] },
            { op: 'palace_has_tuan_triet', palace: 'Phụ Mẫu' },
          ],
        },
        U18_Q6_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Cơ', 'Thiên Lương', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Khoa'] },
          ],
        },
        U18_Q6_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Mã'] },
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Quyền'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ADJ_PAIRS_4, 720_000, 100_000, [
        'U18_Q6_A', 'U18_Q6_B', 'U18_Q6_C', 'U18_Q6_D', 'U18_Q6_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi thời tiết thay đổi hoặc trẻ vui chơi quá sức, phản ứng cơ địa nào dễ gặp hơn?',
      options: [
        { id: 'U18_Q7_A', labelVi: 'Bàn tay bàn chân dễ bị lạnh vào ban đêm' },
        { id: 'U18_Q7_B', labelVi: 'Má dễ bốc nóng đỏ, nhiệt miệng hoặc chảy máu cam nhẹ vào mùa nóng' },
        { id: 'U18_Q7_OTH', labelVi: 'Không xuất hiện hai biểu hiện trên' },
        { id: 'U18_Q7_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        U18_Q7_A: { op: 'shichen_in', branches: [0] },
        U18_Q7_B: { op: 'shichen_in', branches: [6] },
        U18_Q7_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'U18_Q7_A', 'U18_Q7_B', 'U18_Q7_OTH', 'U18_Q7_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi trẻ ăn uống lệch giờ hoặc dùng đồ ngọt béo, phản ứng tiêu hóa – giấc ngủ nào dễ xuất hiện nhất?',
      options: [
        { id: 'U18_Q8_A', labelVi: 'Hay trằn trọc thức giấc hoặc trướng bụng nhẹ vào khoảng 1h–3h sáng' },
        { id: 'U18_Q8_B', labelVi: 'Dễ đầy bụng, chậm tiêu sau bữa trưa hoặc đầu giờ chiều' },
        { id: 'U18_Q8_OTH', labelVi: 'Tiêu hóa và giấc ngủ đều bình ổn' },
        { id: 'U18_Q8_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        U18_Q8_A: { op: 'shichen_in', branches: [1] },
        U18_Q8_B: { op: 'shichen_in', branches: [7] },
        U18_Q8_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'U18_Q8_A', 'U18_Q8_B', 'U18_Q8_OTH', 'U18_Q8_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi trời trở lạnh hoặc hanh khô, dấu hiệu cơ địa nào của trẻ xuất hiện rõ rệt hơn?',
      options: [
        { id: 'U18_Q9_A', labelVi: 'Nhạy cảm đường hô hấp trên, dễ ho khan hoặc nghẹt mũi lúc sáng sớm (3h–5h)' },
        { id: 'U18_Q9_B', labelVi: 'Hay khát nước nhiều hoặc mỏi bắp chân vào cuối buổi chiều' },
        { id: 'U18_Q9_OTH', labelVi: 'Không có biểu hiện nào trong hai nhóm trên' },
        { id: 'U18_Q9_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        U18_Q9_A: { op: 'shichen_in', branches: [2] },
        U18_Q9_B: { op: 'shichen_in', branches: [8] },
        U18_Q9_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'U18_Q9_A', 'U18_Q9_B', 'U18_Q9_OTH', 'U18_Q9_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Về cơ địa nhạy cảm đường tiêu hóa và mũi họng hằng ngày, trẻ hay gặp tình huống nào hơn?',
      options: [
        { id: 'U18_Q10_A', labelVi: 'Đường ruột dễ nhạy cảm với đồ lạnh hoặc sữa vào sáng sớm (5h–7h)' },
        { id: 'U18_Q10_B', labelVi: 'Dễ hắt hơi, nghẹt mũi hoặc khô rát họng khi gió lạnh buổi chiều tối' },
        { id: 'U18_Q10_OTH', labelVi: 'Không có cơ địa nhạy cảm trên' },
        { id: 'U18_Q10_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        U18_Q10_A: { op: 'shichen_in', branches: [3] },
        U18_Q10_B: { op: 'shichen_in', branches: [9] },
        U18_Q10_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'U18_Q10_A', 'U18_Q10_B', 'U18_Q10_OTH', 'U18_Q10_NA'),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Địa thế ngôi nhà nơi trẻ sinh sống lâu nhất trong 6 năm đầu đời có đặc điểm nào rõ nhất?',
      options: [
        { id: 'U18_Q11_A', labelVi: 'Gần hồ nước, sông kênh, công viên rộng hoặc trục đường giao thông thoáng lớn' },
        { id: 'U18_Q11_B', labelVi: 'Khu đất cao ráo yên tĩnh, gần trường học, cơ quan hoặc nơi thờ tự' },
        { id: 'U18_Q11_OTH', labelVi: 'Khu dân cư phố thị tiêu chuẩn không có đặc điểm nổi trội trên' },
        { id: 'U18_Q11_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        U18_Q11_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thái Âm', 'Thiên Đồng', 'Thiên Mã'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
          ],
        },
        U18_Q11_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Phủ', 'Thiên Lương', 'Cô Thần'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
        U18_Q11_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'U18_Q11_A', 'U18_Q11_B', 'U18_Q11_OTH', 'U18_Q11_NA'),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo giấy chứng sinh hoặc lời kể của gia đình, trẻ chào đời vào khoảng thời gian nào?',
      options: [
        { id: 'U18_Q12_A', labelVi: 'Khoảng gần trưa khi nắng lên cao trước bữa cơm trưa (9h–11h)' },
        { id: 'U18_Q12_B', labelVi: 'Khoảng tối muộn trước nửa đêm khi mọi người chuẩn bị đi ngủ (21h–23h)' },
        { id: 'U18_Q12_OTH', labelVi: 'Sinh vào khung giờ khác trong ngày hoặc đêm' },
        { id: 'U18_Q12_NA', labelVi: 'Không còn thông tin khung giờ sinh' },
      ],
      chartPredicates: {
        U18_Q12_A: { op: 'shichen_in', branches: [5] },
        U18_Q12_B: { op: 'shichen_in', branches: [11] },
        U18_Q12_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'U18_Q12_A', 'U18_Q12_B', 'U18_Q12_OTH', 'U18_Q12_NA'),
    },

    // ── Q13..Q24: Expanded Age-Specific Deepening Questions (8 ChartIR + 4 Shichen) ──
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong sinh hoạt học tập và vui chơi hằng ngày, cách trẻ xử lý một bài tập khó hoặc trò chơi mới khớp với kiểu nào nhất?',
      options: [
        { id: 'U18_Q13_A', labelVi: 'Tự tin cầm trịch nhóm bạn, thích nhận vai lớp trưởng hoặc chỉ huy trò chơi' },
        { id: 'U18_Q13_B', labelVi: 'Trầm tĩnh quan sát kỹ hướng dẫn, thích tự mày mò đọc sách hoặc lắp ghép một mình' },
        { id: 'U18_Q13_C', labelVi: 'Phản ứng rất nhanh, giàu năng lượng vận động và thích thử thách mạo hiểm khó hơn tuổi' },
        { id: 'U18_Q13_D', labelVi: 'Hoạt ngôn, thích đặt nhiều câu hỏi lạ và hào hứng với các hoạt động nghệ thuật – khám phá' },
        { id: 'U18_Q13_NA', labelVi: 'Biểu hiện cân bằng, thay đổi tùy từng môn học' },
      ],
      chartPredicates: {
        U18_Q13_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        U18_Q13_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        U18_Q13_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        U18_Q13_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'U18_Q13_A', 'U18_Q13_B', 'U18_Q13_C', 'U18_Q13_D', 'U18_Q13_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Môn học hoặc hoạt động ngoại khóa đầu tiên trẻ từng được thầy cô khen thưởng rõ rệt thuộc nhóm nào?',
      options: [
        { id: 'U18_Q14_A', labelVi: 'Toán học, tin học, lắp ráp kỹ thuật hoặc tư duy logic' },
        { id: 'U18_Q14_B', labelVi: 'Ngữ văn, ngoại ngữ, thuyết trình hoặc hoạt động đội nhóm lớp' },
        { id: 'U18_Q14_C', labelVi: 'Thể thao vận động, võ thuật, chạy nhảy hoặc thi đấu thể lực' },
        { id: 'U18_Q14_D', labelVi: 'Hội họa, âm nhạc, thủ công mỹ thuật hoặc biểu diễn sân khấu' },
        { id: 'U18_Q14_NA', labelVi: 'Học đều các môn / Chưa có giải thưởng nổi bật riêng' },
      ],
      chartPredicates: {
        U18_Q14_A: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Vũ Khúc', 'Thái Âm', 'Văn Xương'] },
        U18_Q14_B: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thái Dương', 'Cự Môn', 'Tử Vi', 'Thiên Tướng'] },
        U18_Q14_C: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thất Sát', 'Phá Quân', 'Liêm Trinh', 'Thiên Mã'] },
        U18_Q14_D: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Tham Lang', 'Thiên Đồng', 'Văn Khúc', 'Hồng Loan'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'U18_Q14_A', 'U18_Q14_B', 'U18_Q14_C', 'U18_Q14_D', 'U18_Q14_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Ở trường học, cách trẻ hòa nhập vào nhóm bạn cùng lớp thực tế nghiêng về tình huống nào?',
      options: [
        { id: 'U18_Q15_A', labelVi: 'Tự chọn bạn thân rất kỹ, có chính kiến rõ và ít bị cuốn theo phong trào lớp' },
        { id: 'U18_Q15_B', labelVi: 'Thích nghi rất nhanh theo từng tập thể mới, dễ thân với bạn xung quanh tùy môi trường' },
        { id: 'U18_Q15_NA', labelVi: 'Trung tính / Thay đổi tùy từng năm học' },
      ],
      chartPredicates: {
        U18_Q15_A: { op: 'menh_vo_chinh_dieu', expected: false },
        U18_Q15_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'U18_Q15_A', 'U18_Q15_B', 'U18_Q15_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi trẻ chào đời ở bệnh viện hoặc nhà hộ sinh, khung cảnh bên ngoài theo lời gia đình kể lại là lúc nào?',
      options: [
        { id: 'U18_Q16_A', labelVi: 'Đêm khuya thanh vắng khi phố xá đã tắt đèn (từ khoảng 21h đến 3h sáng)' },
        { id: 'U18_Q16_B', labelVi: 'Rạng sáng đến sáng sớm khi trời vừa hửng sáng (từ khoảng 3h đến 9h)' },
        { id: 'U18_Q16_C', labelVi: 'Nắng trưa tới đầu buổi chiều (từ khoảng 9h đến 15h)' },
        { id: 'U18_Q16_D', labelVi: 'Cuối chiều đến đầu buổi tối lúc lên đèn (từ khoảng 15h đến 21h)' },
        { id: 'U18_Q16_NA', labelVi: 'Gia đình không còn nhớ ánh sáng trời lúc trẻ ra đời' },
      ],
      chartPredicates: {
        U18_Q16_A: { op: 'shichen_in', branches: [11, 0, 1] },
        U18_Q16_B: { op: 'shichen_in', branches: [2, 3, 4] },
        U18_Q16_C: { op: 'shichen_in', branches: [5, 6, 7] },
        U18_Q16_D: { op: 'shichen_in', branches: [8, 9, 10] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 750_000, 70_000, [
        'U18_Q16_A', 'U18_Q16_B', 'U18_Q16_C', 'U18_Q16_D', 'U18_Q16_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong hồ sơ khám nhi khoa hoặc sức khỏe học đường của trẻ, nhóm vấn đề nào từng phải theo dõi nhiều nhất?',
      options: [
        { id: 'U18_Q17_A', labelVi: 'Khúc xạ mắt (cận thị/loạn thị sớm) hoặc hay đau đầu khi học lâu' },
        { id: 'U18_Q17_B', labelVi: 'Tai mũi họng, viêm họng, viêm mũi dị ứng hoặc phế quản theo mùa' },
        { id: 'U18_Q17_C', labelVi: 'Tiêu hóa, biếng ăn, dễ rối loạn dạ dày khi đổi thức ăn' },
        { id: 'U18_Q17_D', labelVi: 'Da liễu dị ứng, mẩn ngứa hoặc từng chấn thương nhẹ do chạy nhảy vận động' },
        { id: 'U18_Q17_NA', labelVi: 'Sức khỏe ổn định, ít khi phải khám bệnh' },
      ],
      chartPredicates: {
        U18_Q17_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Thái Âm', 'Thiên Cơ', 'Hỏa Tinh'] },
        U18_Q17_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Cự Môn', 'Kình Dương'] },
        U18_Q17_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương', 'Thiên Đồng'] },
        U18_Q17_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Liêm Trinh', 'Tham Lang', 'Phá Quân', 'Thiên Tướng'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 690_000, 100_000, [
        'U18_Q17_A', 'U18_Q17_B', 'U18_Q17_C', 'U18_Q17_D', 'U18_Q17_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Khi gia đình có việc cần bàn về chuyện học hành của trẻ, nguồn ảnh hưởng quyết định chính thường đến từ ai?',
      options: [
        { id: 'U18_Q18_A', labelVi: 'Trẻ tự đề xuất mạnh mẽ và thuyết phục cha mẹ theo ý mình' },
        { id: 'U18_Q18_B', labelVi: 'Theo định hướng của thầy cô giáo hoặc trường học là chủ yếu' },
        { id: 'U18_Q18_C', labelVi: 'Theo truyền thống học tập và góp ý từ dòng họ, người thân lớn tuổi' },
        { id: 'U18_Q18_D', labelVi: 'Theo nhóm bạn đồng trang lứa hoặc câu lạc bộ bên ngoài' },
        { id: 'U18_Q18_NA', labelVi: 'Cha mẹ và trẻ thống nhất đều / Không rõ một nguồn chính' },
      ],
      chartPredicates: {
        U18_Q18_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        U18_Q18_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        U18_Q18_C: { op: 'than_palace_in', palaces: ['Tài Bạch', 'Thiên Di'] },
        U18_Q18_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 700_000, 100_000, [
        'U18_Q18_A', 'U18_Q18_B', 'U18_Q18_C', 'U18_Q18_D', 'U18_Q18_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Về nếp sinh hoạt và bầu không khí dòng họ nội ngoại nơi trẻ lớn lên, mô tả thực tế nào sát nhất?',
      options: [
        { id: 'U18_Q19_A', labelVi: 'Họ hàng sum vầy nề nếp, ông bà sống thọ và trẻ thường xuyên được người lớn trong họ quan tâm' },
        { id: 'U18_Q19_B', labelVi: 'Gia đình trẻ sống tách lập xa quê gốc từ sớm, ít tụ họp dòng họ hoặc tự lập hoàn toàn' },
        { id: 'U18_Q19_C', labelVi: 'Quan hệ họ hàng ở mức bình hòa, gặp gỡ định kỳ vào dịp lễ Tết' },
        { id: 'U18_Q19_NA', labelVi: 'Không rõ bối cảnh dòng họ nội ngoại' },
      ],
      chartPredicates: {
        U18_Q19_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thiên Phủ', 'Thiên Đồng', 'Thiên Lương', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        U18_Q19_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thất Sát', 'Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phúc Đức' },
          ],
        },
        U18_Q19_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'U18_Q19_A', 'U18_Q19_B', 'U18_Q19_C', 'U18_Q19_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Trong những năm tiểu học và trung học cơ sở, điều kiện kinh tế gia đình trẻ biến chuyển theo nhịp nào?',
      options: [
        { id: 'U18_Q20_A', labelVi: 'Tăng trưởng rõ rệt, gia đình mua thêm tài sản hoặc nâng cấp nhà cửa khang trang hơn' },
        { id: 'U18_Q20_B', labelVi: 'Trải qua một đợt thắt chặt hoặc chuyển đổi công việc của cha mẹ rồi ổn định trở lại' },
        { id: 'U18_Q20_C', labelVi: 'Duy trì mức thu nhập đều đặn, ít biến động đột ngột suốt nhiều năm' },
        { id: 'U18_Q20_NA', labelVi: 'Không rõ biến chuyển kinh tế gia đình giai đoạn đó' },
      ],
      chartPredicates: {
        U18_Q20_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Lộc Tồn', 'Thiên Phủ'] },
          ],
        },
        U18_Q20_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
        U18_Q20_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'U18_Q20_A', 'U18_Q20_B', 'U18_Q20_C', 'U18_Q20_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu đối chiếu giữa nửa ngày đầu (từ nửa đêm tới trưa) và nửa ngày sau (từ trưa tới tối), trẻ sinh vào nửa nào?',
      options: [
        { id: 'U18_Q21_A', labelVi: 'Sinh trong nửa đầu ngày (từ sau 23h đêm đến trước 11h trưa)' },
        { id: 'U18_Q21_B', labelVi: 'Sinh trong nửa sau ngày (từ 11h trưa đến trước 23h đêm)' },
        { id: 'U18_Q21_NA', labelVi: 'Gia đình không nhớ sinh vào nửa đầu hay nửa sau ngày' },
      ],
      chartPredicates: {
        U18_Q21_A: { op: 'shichen_in', branches: [0, 1, 2, 3, 4, 5] },
        U18_Q21_B: { op: 'shichen_in', branches: [6, 7, 8, 9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_HALF_DAY, 800_000, 100_000, [
        'U18_Q21_A', 'U18_Q21_B', 'U18_Q21_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong các chuyến đi du lịch hoặc về quê xa nhà, trẻ phản ứng với việc di chuyển như thế nào?',
      options: [
        { id: 'U18_Q22_A', labelVi: 'Rất thích đi xa, hào hứng khám phá nơi mới và nhanh làm quen bạn mới' },
        { id: 'U18_Q22_B', labelVi: 'Chỉ thoải mái khi đi cùng đầy đủ người thân quen thuộc, thích về nhà sớm' },
        { id: 'U18_Q22_C', labelVi: 'Dễ say xe hoặc mệt mỏi khi đổi khí hậu nhưng lại thích quan sát cảnh vật' },
        { id: 'U18_Q22_D', labelVi: 'Từng tham gia trại hè, giao lưu tỉnh ngoài hoặc sống xa cha mẹ ngắn hạn từ nhỏ' },
        { id: 'U18_Q22_NA', labelVi: 'Ít đi xa nên chưa có biểu hiện rõ' },
      ],
      chartPredicates: {
        U18_Q22_A: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thiên Cơ'] },
        U18_Q22_B: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
        U18_Q22_C: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Cự Môn', 'Đà La', 'Địa Không'] },
        U18_Q22_D: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ADJ_PAIRS_4, 690_000, 100_000, [
        'U18_Q22_A', 'U18_Q22_B', 'U18_Q22_C', 'U18_Q22_D', 'U18_Q22_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo trí nhớ người thân về thời điểm đưa sản phụ đi sinh, khung cảnh sinh hoạt thực tế lúc trẻ chào đời là khi nào?',
      options: [
        { id: 'U18_Q23_A', labelVi: 'Từ sau 1h khuya đến sáng sớm tinh mơ (1h–7h): phố xá vắng lặng tới lúc trời hửng sáng' },
        { id: 'U18_Q23_B', labelVi: 'Từ đầu giờ sáng đến hết buổi trưa (7h–13h): mọi người đi học đi làm tới giờ cơm trưa' },
        { id: 'U18_Q23_C', labelVi: 'Từ đầu giờ chiều đến chập tối (13h–19h): qua giờ nghỉ trưa tới lúc tan tầm lên đèn' },
        { id: 'U18_Q23_D', labelVi: 'Từ buổi tối sau bữa cơm đến qua nửa đêm (19h–1h): cả nhà đã ăn tối tới lúc ngủ sâu' },
        { id: 'U18_Q23_NA', labelVi: 'Không có ai nhớ bối cảnh lúc đưa đi sinh' },
      ],
      chartPredicates: {
        U18_Q23_A: { op: 'shichen_in', branches: [1, 2, 3] },
        U18_Q23_B: { op: 'shichen_in', branches: [4, 5, 6] },
        U18_Q23_C: { op: 'shichen_in', branches: [7, 8, 9] },
        U18_Q23_D: { op: 'shichen_in', branches: [10, 11, 0] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_CLOCK_SHIFT1, 740_000, 80_000, [
        'U18_Q23_A', 'U18_Q23_B', 'U18_Q23_C', 'U18_Q23_D', 'U18_Q23_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong nhịp ăn uống và sinh hoạt hằng ngày, cơ thể trẻ bộc lộ phản ứng nào rõ rệt hơn vào hai khung 7h–9h sáng hoặc 19h–21h tối?',
      options: [
        { id: 'U18_Q24_A', labelVi: 'Rất cần ăn đúng bữa sáng (7h–9h); nếu ăn trễ hoặc bỏ bữa sáng là lập tức cồn cào, mệt lả' },
        { id: 'U18_Q24_B', labelVi: 'Buổi tối khung 19h–21h hay bồn chồn khó thả lỏng đầu óc, phải chơi hoặc đọc thêm mới dễ vào giấc' },
        { id: 'U18_Q24_OTH', labelVi: 'Không có phản ứng rõ rệt ở hai khung 7h–9h sáng và 19h–21h tối' },
        { id: 'U18_Q24_NA', labelVi: 'Không rõ / Ăn ngủ đồng đều' },
      ],
      chartPredicates: {
        U18_Q24_A: { op: 'shichen_in', branches: [4] },
        U18_Q24_B: { op: 'shichen_in', branches: [10] },
        U18_Q24_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'U18_Q24_A', 'U18_Q24_B', 'U18_Q24_OTH', 'U18_Q24_NA'),
    },
  ],
};
