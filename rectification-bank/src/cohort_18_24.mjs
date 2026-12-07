/**
 * Cohort 2: 18_24 (minAge: 18, maxAge: 24) — 24 Objective Anti-Barnum Questions
 * (14 ChartIR-driven + 10 Shichen/Circadian-driven; 0% Địa Chi leakage)
 * Covers university, vocational training, early relocation & first-income milestones (<25 adult tier).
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

export const COHORT_18_24 = {
  ageCohort: '18_24',
  minAge: 18,
  maxAge: 24,
  prefix: 'RB-1824',
  questions: [
    // ── Q01..Q12: Core Orthogonal & Opposite-Axis Questions (6 Shichen + 6 ChartIR) ──
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi ôn thi đại học hoặc tập trung làm đồ án khó ở tuổi 18–24, khung giờ nào não bộ bạn minh mẫn và đạt hiệu suất cao nhất?',
      options: [
        { id: 'Y18_Q1_A', labelVi: 'Tập trung sâu nhất từ đêm khuya tới rạng sáng' },
        { id: 'Y18_Q1_B', labelVi: 'Minh mẫn và xử lý bài vở nhanh nhất suốt buổi sáng' },
        { id: 'Y18_Q1_C', labelVi: 'Năng suất cao và sung sức nhất từ trưa tới xế chiều' },
        { id: 'Y18_Q1_D', labelVi: 'Tập trung hiệu quả nhất vào chập tối đến trước nửa đêm' },
        { id: 'Y18_Q1_NA', labelVi: 'Linh hoạt đều mọi khung giờ / Không cố định' },
      ],
      chartPredicates: {
        Y18_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
        Y18_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
        Y18_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
        Y18_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
        'Y18_Q1_A', 'Y18_Q1_B', 'Y18_Q1_C', 'Y18_Q1_D', 'Y18_Q1_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Vị thế tự lập chi tiêu và sự gắn kết của bạn trong hàng anh chị em ruột hiện nay khớp với mẫu nào?',
      options: [
        { id: 'Y18_Q2_A', labelVi: 'Là con một hoặc người tự chủ tài chính sớm nhất trong anh chị em' },
        { id: 'Y18_Q2_B', labelVi: 'Anh chị em cách tuổi xa hoặc mỗi người theo một hướng hoàn toàn tách biệt' },
        { id: 'Y18_Q2_C', labelVi: 'Bạn thường là người đứng ra quyết định hoặc gánh vác việc chung cho anh chị em' },
        { id: 'Y18_Q2_D', labelVi: 'Anh chị em gần tuổi, từng hỗ trợ chỗ ở hoặc giới thiệu việc làm thêm cho nhau' },
        { id: 'Y18_Q2_NA', labelVi: 'Không rõ / Không khớp đặc thù nào' },
      ],
      chartPredicates: {
        Y18_Q2_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        Y18_Q2_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        Y18_Q2_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        Y18_Q2_D: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [3] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
        'Y18_Q2_A', 'Y18_Q2_B', 'Y18_Q2_C', 'Y18_Q2_D', 'Y18_Q2_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Quỹ đạo học tập và dịch chuyển địa bàn sống của bạn từ năm 18 tuổi tới nay diễn ra thế nào?',
      options: [
        { id: 'Y18_Q3_A', labelVi: 'Đi thẳng một chuyên ngành chọn từ đầu, bước ngoặt lớn đến từ một kỳ thi tuyển duy nhất' },
        { id: 'Y18_Q3_B', labelVi: 'Học tập và làm việc ngay tại địa phương gia đình hoặc ưu tiên nền tảng ổn định ít xê dịch' },
        { id: 'Y18_Q3_C', labelVi: 'Rời quê đi tỉnh/nước khác ngay tuổi 18 hoặc từng chủ động rẽ ngang đổi ngành học' },
        { id: 'Y18_Q3_NA', labelVi: 'Lộ trình khác / Không xác định rõ' },
      ],
      chartPredicates: {
        Y18_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        Y18_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
        Y18_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
        'Y18_Q3_A', 'Y18_Q3_B', 'Y18_Q3_C', 'Y18_Q3_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu từng có vết sẹo nhỏ, nhổ răng khôn lệch hoặc bên cơ vai – cổ hay mỏi hơn khi ngồi học, chúng tập trung ở phía nào?',
      options: [
        { id: 'Y18_Q4_A', labelVi: 'Tập trung rõ hơn ở nửa người bên trái hoặc vùng đầu mặt' },
        { id: 'Y18_Q4_B', labelVi: 'Tập trung rõ hơn ở nửa người bên phải' },
        { id: 'Y18_Q4_NA', labelVi: 'Cân bằng hai bên / Chưa từng có sẹo hay tiểu phẫu' },
      ],
      chartPredicates: {
        Y18_Q4_A: { op: 'menh_branch_parity', parity: 0 },
        Y18_Q4_B: { op: 'menh_branch_parity', parity: 1 },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
        'Y18_Q4_A', 'Y18_Q4_B', 'Y18_Q4_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khoản thu nhập tự kiếm đáng kể đầu tiên của bạn trong giai đoạn sinh viên/khởi đầu sự nghiệp đến từ mảng nào?',
      options: [
        { id: 'Y18_Q5_A', labelVi: 'Nghiên cứu, lập trình, phân tích dữ liệu hoặc nhận dự án độc lập làm từ xa' },
        { id: 'Y18_Q5_B', labelVi: 'Giảng dạy, gia sư, biên tập, thiết kế hoặc trợ giảng học thuật' },
        { id: 'Y18_Q5_C', labelVi: 'Kinh doanh, truyền thông, tổ chức sự kiện hoặc bán hàng trực tiếp' },
        { id: 'Y18_Q5_D', labelVi: 'Kỹ thuật vận hành, tài chính kế toán hoặc thực tập doanh nghiệp quy chuẩn' },
        { id: 'Y18_Q5_NA', labelVi: 'Chưa đi làm hoặc đa dạng không phân nhóm' },
      ],
      chartPredicates: {
        Y18_Q5_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Cự Môn', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Kỵ'] },
          ],
        },
        Y18_Q5_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Văn Xương', 'Văn Khúc', 'Thiên Lương'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Khoa'] },
          ],
        },
        Y18_Q5_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thái Dương', 'Tham Lang', 'Thiên Mã'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Lộc'] },
          ],
        },
        Y18_Q5_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Vũ Khúc', 'Thiên Phủ', 'Thất Sát'] },
            { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Quyền'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
        'Y18_Q5_A', 'Y18_Q5_B', 'Y18_Q5_C', 'Y18_Q5_D', 'Y18_Q5_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Trong giai đoạn 18–24 tuổi hiện nay, ưu tiên thực tế chiếm nhiều thời gian và ngân sách nhất của bạn nằm ở trục nào?',
      options: [
        { id: 'Y18_Q6_A', labelVi: 'Khẳng định bản sắc cá nhân, nâng cấp học vấn và tự do tinh thần' },
        { id: 'Y18_Q6_B', labelVi: 'Tích lũy kinh nghiệm thực tập, chứng chỉ nghề nghiệp và thăng tiến sớm' },
        { id: 'Y18_Q6_C', labelVi: 'Mở rộng trải nghiệm xa nhà, du học/chuyển vùng và kiếm thu nhập độc lập' },
        { id: 'Y18_Q6_D', labelVi: 'Gắn bó với một mối quan hệ tình cảm nghiêm túc hướng tới tương lai chung' },
        { id: 'Y18_Q6_NA', labelVi: 'Cân bằng đều các mặt / Chưa rõ trọng tâm' },
      ],
      chartPredicates: {
        Y18_Q6_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        Y18_Q6_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        Y18_Q6_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        Y18_Q6_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 720_000, 100_000, [
        'Y18_Q6_A', 'Y18_Q6_B', 'Y18_Q6_C', 'Y18_Q6_D', 'Y18_Q6_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi thức khuya chạy hạn bài tập hoặc thiếu ngủ nhiều ngày liên tiếp, biểu hiện cơ thể nào rõ nhất ở bạn?',
      options: [
        { id: 'Y18_Q7_A', labelVi: 'Bàn chân dễ lạnh buốt hoặc mỏi vùng thắt lưng khi ngồi học lâu' },
        { id: 'Y18_Q7_B', labelVi: 'Nhịp tim đập nhanh rõ khi uống cà phê, kèm khô rát mắt' },
        { id: 'Y18_Q7_OTH', labelVi: 'Không nhạy cảm đặc biệt ở hai nhóm biểu hiện này' },
        { id: 'Y18_Q7_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        Y18_Q7_A: { op: 'shichen_in', branches: [0] },
        Y18_Q7_B: { op: 'shichen_in', branches: [6] },
        Y18_Q7_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'Y18_Q7_A', 'Y18_Q7_B', 'Y18_Q7_OTH', 'Y18_Q7_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi bỏ bữa hoặc ăn uống lệch giờ trong mùa thi cử, phản ứng tiêu hóa – giấc ngủ nào hay gặp nhất?',
      options: [
        { id: 'Y18_Q8_A', labelVi: 'Dễ căng tức vùng hạ sườn và ngủ chập chờn đoạn 1h–3h sáng' },
        { id: 'Y18_Q8_B', labelVi: 'Dễ trào ngược dạ dày hoặc đầy hơi chướng bụng vào đầu giờ chiều' },
        { id: 'Y18_Q8_OTH', labelVi: 'Hệ tiêu hóa ổn định ít biểu hiện' },
        { id: 'Y18_Q8_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        Y18_Q8_A: { op: 'shichen_in', branches: [1] },
        Y18_Q8_B: { op: 'shichen_in', branches: [7] },
        Y18_Q8_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'Y18_Q8_A', 'Y18_Q8_B', 'Y18_Q8_OTH', 'Y18_Q8_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong nhịp sinh hoạt tuổi sinh viên khi thời tiết chuyển mùa, bạn hay gặp dấu hiệu nào hơn?',
      options: [
        { id: 'Y18_Q9_A', labelVi: 'Dễ nghẹt mũi, ho khan hoặc nhạy cảm phế quản lúc sáng sớm (3h–5h)' },
        { id: 'Y18_Q9_B', labelVi: 'Dễ khát nước về chiều hoặc căng mỏi bắp chân cuối ngày' },
        { id: 'Y18_Q9_OTH', labelVi: 'Không gặp hai biểu hiện trên' },
        { id: 'Y18_Q9_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        Y18_Q9_A: { op: 'shichen_in', branches: [2] },
        Y18_Q9_B: { op: 'shichen_in', branches: [8] },
        Y18_Q9_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'Y18_Q9_A', 'Y18_Q9_B', 'Y18_Q9_OTH', 'Y18_Q9_NA'),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Về cơ địa nhạy cảm niêm mạc hằng ngày ở tuổi 18–24, bạn thường gặp tình huống nào rõ hơn?',
      options: [
        { id: 'Y18_Q10_A', labelVi: 'Đường ruột nhạy cảm với sữa hoặc đồ lạnh vào sáng sớm (5h–7h)' },
        { id: 'Y18_Q10_B', labelVi: 'Viêm mũi dị ứng hoặc khô rát họng mỗi khi gió lạnh chiều tối' },
        { id: 'Y18_Q10_OTH', labelVi: 'Không có cơ địa nhạy cảm trên' },
        { id: 'Y18_Q10_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        Y18_Q10_A: { op: 'shichen_in', branches: [3] },
        Y18_Q10_B: { op: 'shichen_in', branches: [9] },
        Y18_Q10_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'Y18_Q10_A', 'Y18_Q10_B', 'Y18_Q10_OTH', 'Y18_Q10_NA'),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo lời kể của cha mẹ hoặc giấy chứng sinh, thời điểm bạn chào đời rơi vào khung nào sau đây?',
      options: [
        { id: 'Y18_Q11_A', labelVi: 'Buổi sáng lúc phố xá vừa nhộn nhịp bắt đầu ngày làm việc (7h–9h)' },
        { id: 'Y18_Q11_B', labelVi: 'Buổi tối sau giờ cơm chiều khi gia đình đã sum họp nghỉ ngơi (19h–21h)' },
        { id: 'Y18_Q11_OTH', labelVi: 'Sinh vào khung giờ khác trong ngày hoặc đêm' },
        { id: 'Y18_Q11_NA', labelVi: 'Gia đình hoàn toàn không nhớ khung giờ sinh' },
      ],
      chartPredicates: {
        Y18_Q11_A: { op: 'shichen_in', branches: [4] },
        Y18_Q11_B: { op: 'shichen_in', branches: [10] },
        Y18_Q11_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'Y18_Q11_A', 'Y18_Q11_B', 'Y18_Q11_OTH', 'Y18_Q11_NA'),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Khoảng cách địa lý sinh sống hiện tại giữa bạn và gia đình gốc (cha mẹ, anh chị em) thuộc nhóm nào?',
      options: [
        { id: 'Y18_Q12_A', labelVi: 'Đang học đại học hoặc làm việc ở thành phố/quốc gia khác xa gia đình' },
        { id: 'Y18_Q12_B', labelVi: 'Sống chung nhà hoặc ở cùng thành phố, gặp gỡ gia đình hằng tuần' },
        { id: 'Y18_Q12_OTH', labelVi: 'Ở cách một quãng trung bình, đi về định kỳ theo tháng hoặc dịp lễ' },
        { id: 'Y18_Q12_NA', labelVi: 'Không rõ' },
      ],
      chartPredicates: {
        Y18_Q12_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thất Sát'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
          ],
        },
        Y18_Q12_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Phủ', 'Thái Âm', 'Tả Phụ'] },
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
          ],
        },
        Y18_Q12_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'Y18_Q12_A', 'Y18_Q12_B', 'Y18_Q12_OTH', 'Y18_Q12_NA'),
    },

    // ── Q13..Q24: Expanded 18–24 Deepening Questions (8 ChartIR + 4 Shichen) ──
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi tham gia dự án nhóm ở đại học hoặc kỳ thực tập đầu tiên (18–24 tuổi), vai trò thực tế bạn thường đảm nhận là gì?',
      options: [
        { id: 'Y18_Q13_A', labelVi: 'Làm trưởng nhóm điều phối phân công tiến độ và đại diện bảo vệ trước hội đồng' },
        { id: 'Y18_Q13_B', labelVi: 'Phụ trách phân tích chuyên sâu, viết báo cáo kỹ thuật hoặc thiết kế phương án hậu cần' },
        { id: 'Y18_Q13_C', labelVi: 'Trực tiếp xông pha giải quyết khâu khó nhất, làm việc tốc độ cao dưới áp lực hạn chót' },
        { id: 'Y18_Q13_D', labelVi: 'Phụ trách thuyết trình, kết nối đối ngoại, sáng tạo nội dung hoặc phản biện ý tưởng' },
        { id: 'Y18_Q13_NA', labelVi: 'Đảm nhận linh hoạt nhiều vai trò khác nhau' },
      ],
      chartPredicates: {
        Y18_Q13_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        Y18_Q13_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        Y18_Q13_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        Y18_Q13_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'Y18_Q13_A', 'Y18_Q13_B', 'Y18_Q13_C', 'Y18_Q13_D', 'Y18_Q13_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi chọn ngành học hoặc định hướng nghề nghiệp đầu tiên sau tuổi 18, cơ chế ra quyết định thực tế của bạn giống mẫu nào nhất?',
      options: [
        { id: 'Y18_Q14_A', labelVi: 'Tự mình quyết định dứt khoát theo sở thích lõi dù gia đình góp ý hướng khác' },
        { id: 'Y18_Q14_B', labelVi: 'Chịu ảnh hưởng mạnh từ môi trường xung quanh, gợi ý của thầy cô hoặc bạn bè cùng khóa' },
        { id: 'Y18_Q14_NA', labelVi: 'Kết hợp cả hai / Không nghiêng hẳn bên nào' },
      ],
      chartPredicates: {
        Y18_Q14_A: { op: 'menh_vo_chinh_dieu', expected: false },
        Y18_Q14_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'Y18_Q14_A', 'Y18_Q14_B', 'Y18_Q14_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Theo thông tin từ sổ tiêm chủng hoặc lời kể mẹ, bạn ra đời vào khoảng ánh sáng nào trong ngày?',
      options: [
        { id: 'Y18_Q15_A', labelVi: 'Tối muộn tới nửa đêm rạng sáng (khoảng 21h đến 3h)' },
        { id: 'Y18_Q15_B', labelVi: 'Rạng sáng tới giữa buổi sáng (khoảng 3h đến 9h)' },
        { id: 'Y18_Q15_C', labelVi: 'Gần trưa tới đầu giờ chiều (khoảng 9h đến 15h)' },
        { id: 'Y18_Q15_D', labelVi: 'Chiều muộn tới đầu buổi tối (khoảng 15h đến 21h)' },
        { id: 'Y18_Q15_NA', labelVi: 'Không có thông tin khoảng ánh sáng lúc sinh' },
      ],
      chartPredicates: {
        Y18_Q15_A: { op: 'shichen_in', branches: [11, 0, 1] },
        Y18_Q15_B: { op: 'shichen_in', branches: [2, 3, 4] },
        Y18_Q15_C: { op: 'shichen_in', branches: [5, 6, 7] },
        Y18_Q15_D: { op: 'shichen_in', branches: [8, 9, 10] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 750_000, 70_000, [
        'Y18_Q15_A', 'Y18_Q15_B', 'Y18_Q15_C', 'Y18_Q15_D', 'Y18_Q15_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Nguồn hỗ trợ quan trọng nhất giúp bạn có cơ hội thực tập, học bổng hoặc dự án đầu tiên thường đến từ đâu?',
      options: [
        { id: 'Y18_Q16_A', labelVi: 'Thầy cô hướng dẫn, đàn anh đàn chị khóa trên hoặc người cố vấn lớn tuổi' },
        { id: 'Y18_Q16_B', labelVi: 'Nhóm bạn thân cùng lớp, câu lạc bộ sinh viên hoặc cộng đồng chuyên ngành' },
        { id: 'Y18_Q16_C', labelVi: 'Hoàn toàn tự nộp hồ sơ cạnh tranh công khai không qua giới thiệu' },
        { id: 'Y18_Q16_D', labelVi: 'Mạng lưới quen biết của cha mẹ hoặc người thân trong gia đình' },
        { id: 'Y18_Q16_NA', labelVi: 'Chưa từng đi thực tập hoặc nhiều nguồn đan xen' },
      ],
      chartPredicates: {
        Y18_Q16_A: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Thiên Khôi', 'Thiên Việt', 'Thiên Lương', 'Văn Xương'] },
        Y18_Q16_B: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Đồng', 'Tham Lang'] },
        Y18_Q16_C: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Thất Sát', 'Vũ Khúc', 'Cô Thần', 'Kình Dương'] },
        Y18_Q16_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương', 'Lộc Tồn'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ALT_QUAD, 700_000, 100_000, [
        'Y18_Q16_A', 'Y18_Q16_B', 'Y18_Q16_C', 'Y18_Q16_D', 'Y18_Q16_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Trong giai đoạn 18–24 tuổi, tình trạng sức khỏe nào từng khiến bạn phải đi khám hoặc uống thuốc nhiều lần nhất?',
      options: [
        { id: 'Y18_Q17_A', labelVi: 'Mất ngủ, đau nửa đầu, căng thẳng thần kinh hoặc tăng độ cận nhanh' },
        { id: 'Y18_Q17_B', labelVi: 'Đau dạ dày, viêm đại tràng nhẹ hoặc rối loạn tiêu hóa khi ăn ngoài' },
        { id: 'Y18_Q17_C', labelVi: 'Viêm xoang, viêm mũi dị ứng hoặc cảm cúm đường hô hấp' },
        { id: 'Y18_Q17_D', labelVi: 'Mụn nội tiết, dị ứng da hoặc chấn thương khớp khi tập thể thao' },
        { id: 'Y18_Q17_NA', labelVi: 'Khỏe mạnh, hầu như không phải khám bệnh' },
      ],
      chartPredicates: {
        Y18_Q17_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thiên Cơ', 'Thái Dương', 'Thái Âm', 'Linh Tinh'] },
        Y18_Q17_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Đồng', 'Cự Môn'] },
        Y18_Q17_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Kình Dương', 'Đà La'] },
        Y18_Q17_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Liêm Trinh', 'Tham Lang', 'Phá Quân', 'Hỏa Tinh'] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 690_000, 100_000, [
        'Y18_Q17_A', 'Y18_Q17_B', 'Y18_Q17_C', 'Y18_Q17_D', 'Y18_Q17_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Chuyện quản lý tiền sinh hoạt và khoản tiết kiệm cá nhân đầu tiên ở tuổi 18–24 của bạn có đặc điểm nào?',
      options: [
        { id: 'Y18_Q18_A', labelVi: 'Sớm có quỹ tiết kiệm hoặc đầu tư nhỏ có kỷ luật ngay từ những năm đại học' },
        { id: 'Y18_Q18_B', labelVi: 'Từng có một lần hao hụt tiền đáng nhớ do mua sắm bốc đồng, cho mượn hoặc đầu tư thử' },
        { id: 'Y18_Q18_C', labelVi: 'Thu chi vừa đủ dùng theo từng tháng, chưa có biến động lớn' },
        { id: 'Y18_Q18_NA', labelVi: 'Chưa tự quản lý tài chính riêng' },
      ],
      chartPredicates: {
        Y18_Q18_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Tài Bạch', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
            { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Lộc Tồn', 'Thiên Phủ', 'Vũ Khúc'] },
          ],
        },
        Y18_Q18_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Địa Không', 'Địa Kiếp', 'Phá Quân'] },
            { op: 'palace_has_sihua', palace: 'Tài Bạch', transforms: ['Hóa Kỵ'] },
          ],
        },
        Y18_Q18_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'Y18_Q18_A', 'Y18_Q18_B', 'Y18_Q18_C', 'Y18_Q18_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Khi đối mặt áp lực thi cử hoặc biến cố đầu đời ở tuổi 18–24, điểm tựa tinh thần và nếp sống dòng họ của bạn giống mẫu nào?',
      options: [
        { id: 'Y18_Q19_A', labelVi: 'Hậu phương gia đình – dòng họ hòa thuận vững vàng, dễ tìm thấy sự nâng đỡ tinh thần khi khó khăn' },
        { id: 'Y18_Q19_B', labelVi: 'Tự gồng gánh áp lực một mình, hay suy tư căng thẳng hoặc ít chia sẻ khó khăn với họ hàng' },
        { id: 'Y18_Q19_C', labelVi: 'Đời sống tinh thần bình ổn, tự cân bằng dần theo thời gian' },
        { id: 'Y18_Q19_NA', labelVi: 'Không rõ / Không nghiêng về mẫu nào' },
      ],
      chartPredicates: {
        Y18_Q19_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thiên Đồng', 'Thiên Lương', 'Thiên Phủ', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        Y18_Q19_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Phá Quân', 'Thất Sát', 'Địa Không', 'Hỏa Tinh'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phúc Đức' },
          ],
        },
        Y18_Q19_C: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 700_000, 100_000, [
        'Y18_Q19_A', 'Y18_Q19_B', 'Y18_Q19_C', 'Y18_Q19_NA',
      ]),
    },
    {
      category: 'KINSHIP_TOPOLOGY',
      promptVi:
        'Mối tình nghiêm túc đầu tiên (hoặc xu hướng tình cảm từ 18 đến 24 tuổi) của bạn phản ánh đặc điểm nào?',
      options: [
        { id: 'Y18_Q20_A', labelVi: 'Quen qua môi trường học tập/công việc và gắn bó bền bỉ nhiều năm' },
        { id: 'Y18_Q20_B', labelVi: 'Có chênh lệch tuổi tác rõ hoặc từng trải qua giai đoạn yêu xa khác tỉnh/nước' },
        { id: 'Y18_Q20_C', labelVi: 'Tập trung hoàn toàn vào học tập sự nghiệp, chưa từng có mối quan hệ kéo dài trên 1 năm' },
        { id: 'Y18_Q20_D', labelVi: 'Từng có bước ngoặt chia tay hoặc biến cố cảm xúc sâu sắc trước tuổi 24' },
        { id: 'Y18_Q20_NA', labelVi: 'Không rõ / Không thuộc các mẫu trên' },
      ],
      chartPredicates: {
        Y18_Q20_A: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Tướng', 'Tả Phụ'] },
        Y18_Q20_B: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Lương', 'Thiên Mã', 'Thái Dương', 'Thiên Cơ'] },
        Y18_Q20_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Cô Thần', 'Quả Tú', 'Vũ Khúc'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
        Y18_Q20_D: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Phá Quân', 'Thất Sát', 'Liêm Trinh'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
          ],
        },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_ADJ_PAIRS_4, 690_000, 100_000, [
        'Y18_Q20_A', 'Y18_Q20_B', 'Y18_Q20_C', 'Y18_Q20_D', 'Y18_Q20_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Nếu chỉ nhớ đại khái bạn sinh vào nửa đầu ngày (đêm khuya tới trước trưa) hay nửa sau ngày (trưa tới tối), thông tin nào khớp hơn?',
      options: [
        { id: 'Y18_Q21_A', labelVi: 'Sinh trong nửa đầu ngày (từ sau 23h đêm đến trước 11h trưa)' },
        { id: 'Y18_Q21_B', labelVi: 'Sinh trong nửa sau ngày (từ 11h trưa đến trước 23h đêm)' },
        { id: 'Y18_Q21_NA', labelVi: 'Hoàn toàn không nhớ sinh ban sáng hay ban chiều' },
      ],
      chartPredicates: {
        Y18_Q21_A: { op: 'shichen_in', branches: [0, 1, 2, 3, 4, 5] },
        Y18_Q21_B: { op: 'shichen_in', branches: [6, 7, 8, 9, 10, 11] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_HALF_DAY, 800_000, 100_000, [
        'Y18_Q21_A', 'Y18_Q21_B', 'Y18_Q21_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi nhắc lại ngày bạn chào đời, gia đình còn nhớ mốc sinh hoạt liên tục nào diễn ra đúng lúc đó?',
      options: [
        { id: 'Y18_Q22_A', labelVi: 'Khuya muộn tới sáng tinh mơ (1h–7h): cả nhà còn ngủ say tới lúc mở cửa chuẩn bị ngày mới' },
        { id: 'Y18_Q22_B', labelVi: 'Buổi sáng tới hết giờ trưa (7h–13h): giờ hành chính buổi sáng tới lúc ăn cơm trưa' },
        { id: 'Y18_Q22_C', labelVi: 'Đầu giờ chiều tới chập tối (13h–19h): sau giờ nghỉ trưa tới lúc tan học, tan ca chiều' },
        { id: 'Y18_Q22_D', labelVi: 'Buổi tối tới qua nửa đêm (19h–1h): sau bữa cơm chiều tối tới lúc phố xá tắt đèn' },
        { id: 'Y18_Q22_NA', labelVi: 'Gia đình không còn nhớ mốc sinh hoạt lúc sinh' },
      ],
      chartPredicates: {
        Y18_Q22_A: { op: 'shichen_in', branches: [1, 2, 3] },
        Y18_Q22_B: { op: 'shichen_in', branches: [4, 5, 6] },
        Y18_Q22_C: { op: 'shichen_in', branches: [7, 8, 9] },
        Y18_Q22_D: { op: 'shichen_in', branches: [10, 11, 0] },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_CLOCK_SHIFT1, 740_000, 80_000, [
        'Y18_Q22_A', 'Y18_Q22_B', 'Y18_Q22_C', 'Y18_Q22_D', 'Y18_Q22_NA',
      ]),
    },
    {
      category: 'RETRODICTIVE_TIMELINE',
      promptVi:
        'Khi bước vào môi trường học tập hay làm việc mới xa nơi sinh ra, trải nghiệm thích nghi bên ngoài của bạn giống mẫu nào?',
      options: [
        { id: 'Y18_Q23_A', labelVi: 'Thích xê dịch, nhanh chóng mở rộng quan hệ xã hội và dễ gặp cơ hội ở tỉnh/nước ngoài' },
        { id: 'Y18_Q23_B', labelVi: 'Ban đầu hay dè dặt, cần có người quen hoặc bạn thân đi cùng mới yên tâm ổn định' },
        { id: 'Y18_Q23_NA', labelVi: 'Trung tính / Chưa từng sống xa nơi sinh' },
      ],
      chartPredicates: {
        Y18_Q23_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thiên Cơ', 'Tham Lang'] },
            { op: 'palace_has_sihua', palace: 'Thiên Di', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
          ],
        },
        Y18_Q23_B: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 740_000, 120_000, [
        'Y18_Q23_A', 'Y18_Q23_B', 'Y18_Q23_NA',
      ]),
    },
    {
      category: 'SOMATIC_MEDICAL',
      promptVi:
        'Khi theo dõi sức bền và nhịp tỉnh táo ở tuổi 18–24, bạn có gặp rõ một trong hai phản ứng vào khung 9h–11h sáng hoặc 21h–23h tối không?',
      options: [
        { id: 'Y18_Q24_A', labelVi: 'Giữa buổi sáng (9h–11h) dễ tụt đường huyết nhẹ, cồn cào hoặc giảm tập trung nếu chưa nạp tinh bột' },
        { id: 'Y18_Q24_B', labelVi: 'Khung 21h–23h tối vẫn còn tỉnh táo cao độ, dễ khó tắt mạch suy nghĩ để ngủ trước 23h' },
        { id: 'Y18_Q24_OTH', labelVi: 'Không gặp rõ hai biểu hiện ở khung 9h–11h và 21h–23h' },
        { id: 'Y18_Q24_NA', labelVi: 'Không rõ / Thể lực thay đổi thất thường' },
      ],
      chartPredicates: {
        Y18_Q24_A: { op: 'shichen_in', branches: [5] },
        Y18_Q24_B: { op: 'shichen_in', branches: [11] },
        Y18_Q24_OTH: { op: 'otherwise' },
      },
      likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'Y18_Q24_A', 'Y18_Q24_B', 'Y18_Q24_OTH', 'Y18_Q24_NA'),
    },
  ],
};
