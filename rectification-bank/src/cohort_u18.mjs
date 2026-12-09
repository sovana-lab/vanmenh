/**
 * Cohort 1: U18 (minAge: 0, maxAge: 17) — 24 Classical 100% ChartIR-Driven Questions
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

export const COHORT_U18 = {
  ageCohort: 'U18',
  minAge: 0,
  maxAge: 17,
  prefix: 'RB-U18',
  questions: [
    // ── AXIS 1: PERSONALITY_SHADOW (6 questions) ──
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi gia đình có việc cần bàn về chuyện học hành hay sở thích của trẻ, nguồn tác động quyết định thực tế thường nghiêng về đâu?',
      [
        { id: 'U18_Q1_A', labelVi: 'Trẻ tự giữ lập trường mạnh mẽ, bảo vệ ý muốn cá nhân hoặc nếp tinh thần riêng' },
        { id: 'U18_Q1_B', labelVi: 'Nghe theo định hướng kỷ luật của thầy cô giáo hoặc thành tích trường lớp là chính' },
        { id: 'U18_Q1_C', labelVi: 'Bị hấp dẫn mạnh bởi thế giới bên ngoài, phần thưởng thực tế hoặc các chuyến đi trải nghiệm' },
        { id: 'U18_Q1_D', labelVi: 'Gắn bó mật thiết với cảm xúc của người thân cận hoặc bạn thân nhất để đưa ra lựa chọn' },
        { id: 'U18_Q1_NA', labelVi: 'Chưa bộc lộ rõ một nguồn chi phối nổi trội' },
      ],
      {
        U18_Q1_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
        U18_Q1_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
        U18_Q1_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
        U18_Q1_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Trong sinh hoạt học tập và vui chơi hằng ngày, cách trẻ xử lý một bài toán hóc búa hoặc trò chơi mới khớp với kiểu nào nhất?',
      [
        { id: 'U18_Q2_A', labelVi: 'Thích cầm trịch nhóm bạn, tự tin phân vai chỉ huy và muốn làm người đứng đầu' },
        { id: 'U18_Q2_B', labelVi: 'Trầm tĩnh quan sát kỹ quy luật, thích tự đọc sách hoặc suy luận một mình trước khi làm' },
        { id: 'U18_Q2_C', labelVi: 'Phản ứng rất nhanh, quyết liệt, thích thử thách khó và dễ sốt ruột nếu tiến độ chậm' },
        { id: 'U18_Q2_D', labelVi: 'Hoạt ngôn, tò mò đặt nhiều câu hỏi lạ và giàu cảm hứng với nghệ thuật – khám phá' },
        { id: 'U18_Q2_NA', labelVi: 'Biểu hiện cân bằng, thay đổi tùy từng môn học' },
      ],
      {
        U18_Q2_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thái Dương'] },
        U18_Q2_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Văn Xương'] },
        U18_Q2_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        U18_Q2_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Đồng', 'Tham Lang', 'Cự Môn', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Ở trường học, cách trẻ hòa nhập vào nhóm bạn cùng lớp và giữ chính kiến riêng nghiêng về mẫu nào?',
      [
        { id: 'U18_Q3_A', labelVi: 'Có cái tôi rõ rệt, tự chọn bạn rất kỹ và ít khi bị cuốn theo trào lưu số đông' },
        { id: 'U18_Q3_B', labelVi: 'Thích nghi rất nhanh theo môi trường mới, tính cách thay đổi rõ tùy nhóm bạn xung quanh' },
        { id: 'U18_Q3_NA', labelVi: 'Trung tính / Chưa quan sát rõ sự khác biệt' },
      ],
      {
        U18_Q3_A: { op: 'menh_vo_chinh_dieu', expected: false },
        U18_Q3_B: { op: 'menh_vo_chinh_dieu', expected: true },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi trẻ bị thua cuộc, bị phê bình hoặc không đạt điểm như ý, điểm yếu cảm xúc nào dễ bộc lộ nhất?',
      [
        { id: 'U18_Q4_A', labelVi: 'Thu mình suy nghĩ tiêu cực kéo dài, hay dằn vặt hoặc giữ ấm ức rất lâu khó nguôi' },
        { id: 'U18_Q4_B', labelVi: 'Nóng nảy bộc phát ngay lập tức, phản ứng gay gắt hoặc cứng đầu không chịu nhận sai' },
        { id: 'U18_Q4_C', labelVi: 'Buồn thoáng qua rồi tự cân bằng lại khá nhanh, ít để bụng sâu' },
        { id: 'U18_Q4_NA', labelVi: 'Không rõ / Biểu hiện cảm xúc chưa cố định' },
      ],
      {
        U18_Q4_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Địa Không', 'Địa Kiếp', 'Đà La'] },
          ],
        },
        U18_Q4_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Hỏa Tinh', 'Linh Tinh'] },
          ],
        },
        U18_Q4_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Khi trẻ có thời gian rảnh hoàn toàn không ai nhắc nhở, trẻ tự tìm niềm vui và nạp lại tinh thần theo kiểu nào?',
      [
        { id: 'U18_Q5_A', labelVi: 'Ưa không gian gọn gàng nề nếp, thích trò chơi có luật rõ ràng hoặc sinh hoạt cùng gia đình' },
        { id: 'U18_Q5_B', labelVi: 'Thích đọc truyện, tưởng tượng, nghe nhạc hoặc suy nghĩ miên man trong góc yên tĩnh' },
        { id: 'U18_Q5_C', labelVi: 'Thích vận động mạnh, tháo lắp đồ vật, chinh phục thử thách hoặc trò chơi đối kháng' },
        { id: 'U18_Q5_D', labelVi: 'Thích trò chuyện tranh luận, giao lưu đông bạn hoặc khám phá nhiều sở thích mới cùng lúc' },
        { id: 'U18_Q5_NA', labelVi: 'Thay đổi thất thường tùy ngày' },
      ],
      {
        U18_Q5_A: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Thiên Lương'] },
        U18_Q5_B: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thái Dương', 'Thái Âm', 'Thiên Cơ', 'Thiên Đồng'] },
        U18_Q5_C: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thất Sát', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh'] },
        U18_Q5_D: { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Tham Lang', 'Cự Môn', 'Văn Xương', 'Văn Khúc'] },
      },
    ),
    makeQ(
      'PERSONALITY_SHADOW',
      'Trong nếp sinh hoạt và kỷ luật hằng ngày ở nhà, tính khí cốt lõi của trẻ khớp với nhận xét nào nhất?',
      [
        { id: 'U18_Q6_A', labelVi: 'Hay cả thèm chóng chán, thích phá vỡ khuôn mẫu cũ hoặc giai đoạn nhỏ từng chậm bộc lộ năng lực' },
        { id: 'U18_Q6_B', labelVi: 'Tự trọng rất cao, nguyên tắc rõ ràng và khó chịu ra mặt nếu người lớn áp đặt vô lý' },
        { id: 'U18_Q6_C', labelVi: 'Mềm mỏng, dễ bảo và biết lựa theo không khí chung của gia đình' },
        { id: 'U18_Q6_NA', labelVi: 'Chưa thể hiện rõ một kiểu tính khí cố định' },
      ],
      {
        U18_Q6_A: {
          op: 'or',
          args: [
            { op: 'palace_has_tuan_triet', palace: 'Mệnh' },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
          ],
        },
        U18_Q6_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Vũ Khúc', 'Thất Sát', 'Kình Dương'] },
            { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Quyền', 'Hóa Khoa'] },
          ],
        },
        U18_Q6_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 2: KINSHIP_ORIGIN (6 questions) ──
    makeQ(
      'KINSHIP_ORIGIN',
      'Thứ bậc sinh và mối tương tác thực tế giữa trẻ với anh chị em ruột khớp với tình huống nào nhất?',
      [
        { id: 'U18_Q7_A', labelVi: 'Là con một hoặc tự lập tách biệt rõ nhất trong nhà' },
        { id: 'U18_Q7_B', labelVi: 'Có anh chị em ruột nhưng cách nhau từ 4 tuổi trở lên hoặc ít chơi chung' },
        { id: 'U18_Q7_C', labelVi: 'Thường đứng ra cầm trịch, bảo vệ hoặc dẫn dắt anh chị em gần tuổi' },
        { id: 'U18_Q7_D', labelVi: 'Anh chị em gần tuổi, quấn quýt và chia sẻ đồ dùng – học tập hòa thuận' },
        { id: 'U18_Q7_NA', labelVi: 'Không rõ / Chưa thuộc các mẫu trên' },
      ],
      {
        U18_Q7_A: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [2] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
          ],
        },
        U18_Q7_B: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [4] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
          ],
        },
        U18_Q7_C: {
          op: 'or',
          args: [
            { op: 'cuc_in', cucNumbers: [6] },
            { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
            { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
          ],
        },
        U18_Q7_D: {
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
      'Trong những năm đầu nuôi con, đặc điểm nghề nghiệp và nếp dạy con của cha mẹ nghiêng về nhóm nào?',
      [
        { id: 'U18_Q8_A', labelVi: 'Cha mẹ làm việc biến động cao, tự doanh hoặc thường xuyên đổi địa bàn công tác' },
        { id: 'U18_Q8_B', labelVi: 'Cha mẹ làm giáo dục, y tế, hành chính hoặc công chức ổn định nề nếp' },
        { id: 'U18_Q8_C', labelVi: 'Cha mẹ làm thương mại, kỹ thuật, tài chính hoặc đòi hỏi kỷ luật học tập khắt khe' },
        { id: 'U18_Q8_D', labelVi: 'Cha mẹ mềm mỏng tâm lý, coi trọng đời sống tinh thần hoặc được họ hàng hỗ trợ sát sao' },
        { id: 'U18_Q8_NA', labelVi: 'Không rõ bối cảnh nghề nghiệp của cha mẹ' },
      ],
      {
        U18_Q8_A: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Thiên Mã'] },
        U18_Q8_B: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thiên Tướng', 'Văn Xương'] },
        U18_Q8_C: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Vũ Khúc', 'Thái Dương', 'Cự Môn', 'Liêm Trinh'] },
        U18_Q8_D: { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thái Âm', 'Thiên Đồng', 'Tử Vi', 'Thiên Cơ'] },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Mối liên kết tình cảm và giao tiếp hằng ngày giữa trẻ với cha mẹ có đặc điểm nào rõ nhất?',
      [
        { id: 'U18_Q9_A', labelVi: 'Rất gần gũi cởi mở, được cha mẹ bao bọc nâng đỡ và dễ tâm sự chuyện trường lớp' },
        { id: 'U18_Q9_B', labelVi: 'Hay khắc khẩu, có khoảng cách thế hệ rõ hoặc từng phải ở xa cha mẹ một giai đoạn' },
        { id: 'U18_Q9_C', labelVi: 'Bình hòa tự nhiên, không quá bám víu cũng không xung khắc gay gắt' },
        { id: 'U18_Q9_NA', labelVi: 'Không rõ / Thay đổi theo từng giai đoạn' },
      ],
      {
        U18_Q9_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Phủ', 'Thiên Lương', 'Thái Âm', 'Thiên Đồng'] },
          ],
        },
        U18_Q9_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phụ Mẫu' },
            { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Địa Kiếp'] },
          ],
        },
        U18_Q9_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Trong vòng tròn bạn bè cùng lớp và thầy cô ở trường, trải nghiệm quan hệ xã hội của trẻ giống mẫu nào?',
      [
        { id: 'U18_Q10_A', labelVi: 'Thường được thầy cô quý mến, có người lớn tuổi hoặc đàn anh đàn chị kèm cặp giúp đỡ' },
        { id: 'U18_Q10_B', labelVi: 'Có nhóm bạn thân đông vui, dễ hòa nhập câu lạc bộ và hoạt động tập thể' },
        { id: 'U18_Q10_C', labelVi: 'Ít bạn thân, có xu hướng chơi độc lập hoặc từng gặp xích mích thị phi với bạn cùng lớp' },
        { id: 'U18_Q10_D', labelVi: 'Chủ yếu chơi thân với các bạn có năng khiếu học thuật, công nghệ hoặc kỷ luật cao' },
        { id: 'U18_Q10_NA', labelVi: 'Chưa có đặc trưng rõ rệt về bạn bè' },
      ],
      {
        U18_Q10_A: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Thiên Khôi', 'Thiên Việt', 'Thiên Lương', 'Tử Vi'] },
        U18_Q10_B: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Đồng', 'Tham Lang'] },
        U18_Q10_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Cô Thần', 'Quả Tú', 'Kình Dương', 'Địa Kiếp', 'Cự Môn'] },
            { op: 'palace_has_sihua', palace: 'Nô Bộc', transforms: ['Hóa Kỵ'] },
          ],
        },
        U18_Q10_D: { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Thiên Cơ', 'Vũ Khúc', 'Thái Dương', 'Thái Âm'] },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Về bầu không khí dòng họ nội ngoại nơi trẻ lớn lên, mô tả thực tế nào sát nhất?',
      [
        { id: 'U18_Q11_A', labelVi: 'Họ hàng sum vầy nề nếp, ông bà sống thọ và trẻ được người lớn trong họ nâng đỡ gần gũi' },
        { id: 'U18_Q11_B', labelVi: 'Gia đình trẻ sống tách lập xa quê gốc từ sớm, ít tụ họp dòng họ hoặc tự xoay xở hoàn toàn' },
        { id: 'U18_Q11_C', labelVi: 'Quan hệ họ hàng ở mức bình hòa, gặp gỡ định kỳ vào dịp lễ Tết' },
        { id: 'U18_Q11_NA', labelVi: 'Không rõ bối cảnh dòng họ nội ngoại' },
      ],
      {
        U18_Q11_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thiên Phủ', 'Thiên Đồng', 'Thiên Lương', 'Thái Âm'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        U18_Q11_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phúc Đức', stars: ['Thất Sát', 'Phá Quân', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Phúc Đức', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phúc Đức' },
          ],
        },
        U18_Q11_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'KINSHIP_ORIGIN',
      'Khi quan sát tình cảm gắn bó của trẻ với người bạn thân nhất hoặc bầu không khí gia đình nhỏ của cha mẹ, mẫu nào khớp hơn?',
      [
        { id: 'U18_Q12_A', labelVi: 'Không khí ấm êm ổn định, gắn kết bền chặt và ít xáo trộn lớn' },
        { id: 'U18_Q12_B', labelVi: 'Cha mẹ hoặc người chăm sóc có chênh lệch tính cách/tuổi tác rõ hoặc hay đi làm xa' },
        { id: 'U18_Q12_C', labelVi: 'Từng trải qua giai đoạn căng thẳng, tranh luận nhiều hoặc biến động lớn trong mái ấm' },
        { id: 'U18_Q12_NA', labelVi: 'Không rõ / Không tiện đánh giá' },
      ],
      {
        U18_Q12_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Thiên Tướng', 'Thái Âm', 'Thiên Đồng'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Lộc', 'Hóa Khoa'] },
          ],
        },
        U18_Q12_B: { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Lương', 'Thiên Mã', 'Thái Dương', 'Thiên Cơ'] },
        U18_Q12_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Phá Quân', 'Thất Sát', 'Vũ Khúc', 'Cô Thần'] },
            { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
          ],
        },
      },
    ),

    // ── AXIS 3: SOMATIC_APPEARANCE (6 questions) ──
    makeQ(
      'SOMATIC_APPEARANCE',
      'Nếu trẻ từng có vết sẹo nhỏ, vết bớt hoặc chấn thương nhẹ ngoài da, vị trí dễ thấy nhất nằm ở phía nào?',
      [
        { id: 'U18_Q13_A', labelVi: 'Nằm rõ hơn ở nửa người bên trái hoặc vùng trán – đầu mặt' },
        { id: 'U18_Q13_B', labelVi: 'Nằm rõ hơn ở nửa người bên phải' },
        { id: 'U18_Q13_NA', labelVi: 'Không có vết sẹo/bớt rõ hoặc cân bằng cả hai bên' },
      ],
      {
        U18_Q13_A: { op: 'menh_branch_parity', parity: 0 },
        U18_Q13_B: { op: 'menh_branch_parity', parity: 1 },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Trong hồ sơ khám nhi khoa hoặc sức khỏe học đường của trẻ, nhóm vấn đề nào từng phải theo dõi nhiều nhất?',
      [
        { id: 'U18_Q14_A', labelVi: 'Khúc xạ mắt (cận thị/loạn thị sớm) hoặc hay đau đầu khi đọc lâu' },
        { id: 'U18_Q14_B', labelVi: 'Tai mũi họng, viêm họng, viêm mũi dị ứng hoặc phế quản theo mùa' },
        { id: 'U18_Q14_C', labelVi: 'Tiêu hóa, biếng ăn, dễ rối loạn dạ dày khi đổi thức ăn' },
        { id: 'U18_Q14_D', labelVi: 'Da liễu dị ứng, mẩn ngứa hoặc từng chấn thương nhẹ do chạy nhảy vận động' },
        { id: 'U18_Q14_NA', labelVi: 'Sức khỏe ổn định, ít khi phải khám bệnh' },
      ],
      {
        U18_Q14_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Thái Âm', 'Thiên Cơ', 'Hỏa Tinh'] },
        U18_Q14_B: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Vũ Khúc', 'Thất Sát', 'Cự Môn', 'Kình Dương'] },
        U18_Q14_C: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Lương', 'Thiên Đồng'] },
        U18_Q14_D: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Liêm Trinh', 'Tham Lang', 'Phá Quân', 'Thiên Tướng'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Về hình dáng tổng thể và thần thái gương mặt của trẻ so với bạn cùng trang lứa, mô tả nào gần đúng nhất?',
      [
        { id: 'U18_Q15_A', labelVi: 'Khung xương chắc khỏe, gương mặt vuông vắn đầy đặn, tác phong đĩnh đạc' },
        { id: 'U18_Q15_B', labelVi: 'Vóc người mảnh khảnh hoặc cao nhanh, nét mặt thanh dài, cử chỉ linh hoạt' },
        { id: 'U18_Q15_C', labelVi: 'Gương mặt tròn trịa mềm mại, ánh mắt hiền hòa, dễ mũm mĩm' },
        { id: 'U18_Q15_D', labelVi: 'Đường nét sắc gọn, ánh mắt lanh lợi mạnh mẽ, giọng nói dứt khoát vang rõ' },
        { id: 'U18_Q15_NA', labelVi: 'Ngoại hình trung bình, khó xếp vào một nhóm riêng' },
      ],
      {
        U18_Q15_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Tử Vi', 'Thiên Phủ', 'Thiên Tướng', 'Vũ Khúc'] },
        U18_Q15_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thiên Cơ', 'Thiên Lương', 'Thái Dương', 'Thất Sát'] },
        U18_Q15_C: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng', 'Tham Lang'] },
        U18_Q15_D: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Liêm Trinh', 'Phá Quân', 'Cự Môn'] },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Khi thời tiết thay đổi đột ngột hoặc trẻ vận động nhiều, phản ứng nhiệt – hàn của cơ địa trẻ nghiêng về kiểu nào?',
      [
        { id: 'U18_Q16_A', labelVi: 'Cơ địa thiên nhiệt: dễ rôm sảy, nhiệt miệng, đỏ mặt hoặc chảy máu cam nhẹ khi trời nóng' },
        { id: 'U18_Q16_B', labelVi: 'Cơ địa thiên hàn: bàn tay bàn chân dễ lạnh, nhạy gió điều hòa hoặc dễ ho khi gặp lạnh' },
        { id: 'U18_Q16_C', labelVi: 'Cơ địa điều hòa, ít nhạy cảm cực đoan với nóng hay lạnh' },
        { id: 'U18_Q16_NA', labelVi: 'Không rõ đặc điểm cơ địa' },
      ],
      {
        U18_Q16_A: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Dương', 'Hỏa Tinh'] },
          ],
        },
        U18_Q16_B: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Thái Âm', 'Thiên Đồng', 'Cự Môn', 'Đà La'] },
            { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng'] },
          ],
        },
        U18_Q16_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Lịch sử ốm vặt và chấn thương của trẻ trong những năm đầu đời thuộc dạng nào?',
      [
        { id: 'U18_Q17_A', labelVi: 'Ít ốm lặt vặt nhưng từng bị té ngã khâu vết thương, gãy tay chân hoặc sốt cao đột ngột' },
        { id: 'U18_Q17_B', labelVi: 'Không bị chấn thương lớn nhưng hay mắc triệu chứng dị ứng/viêm mũi/tiêu hóa lặp lại dai dẳng' },
        { id: 'U18_Q17_C', labelVi: 'Thể trạng đều đặn, ít gặp cả chấn thương lẫn bệnh lặp lại' },
        { id: 'U18_Q17_NA', labelVi: 'Không rõ' },
      ],
      {
        U18_Q17_A: { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Kình Dương', 'Hỏa Tinh', 'Địa Kiếp', 'Thiên Hình', 'Thất Sát'] },
        U18_Q17_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Tật Ách', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_any_star', palace: 'Tật Ách', stars: ['Đà La', 'Linh Tinh', 'Địa Không'] },
            { op: 'palace_has_tuan_triet', palace: 'Tật Ách' },
          ],
        },
        U18_Q17_C: { op: 'otherwise' },
      },
    ),
    makeQ(
      'SOMATIC_APPEARANCE',
      'Ấn tượng đầu tiên của người ngoài khi tiếp xúc với nét mặt và cử chỉ của trẻ thường là gì?',
      [
        { id: 'U18_Q18_A', labelVi: 'Nét mặt thanh tú, có duyên, nụ cười dễ mến hoặc có khiếu biểu cảm nghệ thuật' },
        { id: 'U18_Q18_B', labelVi: 'Nét mặt chững chạc hơn tuổi, ánh nhìn sắc bén hoặc khí chất cá tính mạnh' },
        { id: 'U18_Q18_C', labelVi: 'Gương mặt cân đối hài hòa, không quá thiên về nét mềm mại hay sắc cạnh' },
        { id: 'U18_Q18_NA', labelVi: 'Không rõ nhận xét từ người ngoài' },
      ],
      {
        U18_Q18_A: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Văn Xương', 'Văn Khúc', 'Hồng Loan', 'Đào Hoa', 'Thiên Hỷ'] },
        U18_Q18_B: { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Kình Dương', 'Đà La', 'Thiên Hình', 'Thất Sát', 'Phá Quân', 'Cô Thần'] },
        U18_Q18_C: { op: 'otherwise' },
      },
    ),

    // ── AXIS 4: RETRODICTIVE_EVENTS (6 questions) ──
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Trong 12 năm đầu đời, nơi ở và trường học của gia đình trẻ diễn ra theo quỹ đạo nào?',
      [
        { id: 'U18_Q19_A', labelVi: 'Ở ổn định tại một khu vực chính, chỉ có một bước ngoặt chuyển cấp hoặc đổi lớp rõ rệt' },
        { id: 'U18_Q19_B', labelVi: 'Gắn bó lâu dài tại nhà cũ hoặc nhà ông bà, hầu như không chuyển chỗ ở' },
        { id: 'U18_Q19_C', labelVi: 'Gia đình từng chuyển nhà, đổi quận/tỉnh hoặc đổi trường học ít nhất một lần' },
        { id: 'U18_Q19_NA', labelVi: 'Không rõ / Thông tin trung tính' },
      ],
      {
        U18_Q19_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
        U18_Q19_B: { op: 'menh_branch_group', group: 'TU_MO' },
        U18_Q19_C: { op: 'menh_branch_group', group: 'TU_SINH' },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Nhịp phát triển kỹ năng nói, đi lại và tự lập nếp sinh hoạt của trẻ thời thơ ấu thuộc kiểu nào?',
      [
        { id: 'U18_Q20_A', labelVi: 'Lanh lợi thích nghi rất sớm ngay từ 2–3 tuổi, tiếp thu môi trường mới nhanh' },
        { id: 'U18_Q20_B', labelVi: 'Phát triển đều đặn bền bỉ, có thiên hướng yêu thích đọc – vẽ – học chữ sớm' },
        { id: 'U18_Q20_C', labelVi: 'Vào nếp kỷ luật khá rõ từ cấp 1, có tính ngăn nắp và tự giác sớm' },
        { id: 'U18_Q20_D', labelVi: 'Giai đoạn mẫu giáo hơi chậm hoặc kén môi trường nhưng bật lên rất nhanh từ tiểu học trở đi' },
        { id: 'U18_Q20_NA', labelVi: 'Không có mốc phát triển nào khác biệt rõ' },
      ],
      {
        U18_Q20_A: { op: 'cuc_in', cucNumbers: [2] },
        U18_Q20_B: { op: 'cuc_in', cucNumbers: [3] },
        U18_Q20_C: { op: 'cuc_in', cucNumbers: [4] },
        U18_Q20_D: { op: 'cuc_in', cucNumbers: [5, 6] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Môn học hoặc hoạt động ngoại khóa đầu tiên trẻ từng được thầy cô khen thưởng rõ rệt thuộc nhóm nào?',
      [
        { id: 'U18_Q21_A', labelVi: 'Toán học, tin học, lắp ráp kỹ thuật hoặc tư duy logic' },
        { id: 'U18_Q21_B', labelVi: 'Ngữ văn, ngoại ngữ, thuyết trình hoặc hoạt động đội nhóm lớp' },
        { id: 'U18_Q21_C', labelVi: 'Thể thao vận động, võ thuật, chạy nhảy hoặc thi đấu thể lực' },
        { id: 'U18_Q21_D', labelVi: 'Hội họa, âm nhạc, thủ công mỹ thuật hoặc biểu diễn sân khấu' },
        { id: 'U18_Q21_NA', labelVi: 'Học đều các môn / Chưa có giải thưởng nổi bật riêng' },
      ],
      {
        U18_Q21_A: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Vũ Khúc', 'Thái Âm', 'Văn Xương'] },
        U18_Q21_B: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thái Dương', 'Cự Môn', 'Tử Vi', 'Thiên Tướng'] },
        U18_Q21_C: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thất Sát', 'Phá Quân', 'Liêm Trinh', 'Thiên Mã'] },
        U18_Q21_D: { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Tham Lang', 'Thiên Đồng', 'Thiên Phủ', 'Thiên Lương'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Thói quen sử dụng tiền lì xì hoặc quản lý đồ dùng cá nhân của trẻ bộc lộ xu hướng nào?',
      [
        { id: 'U18_Q22_A', labelVi: 'Rất biết giữ gìn tích cóp, hiếm khi làm mất đồ hoặc tiêu hết tiền ngay' },
        { id: 'U18_Q22_B', labelVi: 'Thích dùng tiền mua sách, đồ chơi trí tuệ hoặc lên kế hoạch đổi món đồ giá trị hơn' },
        { id: 'U18_Q22_C', labelVi: 'Tiêu xài phóng khoáng theo cảm hứng hoặc hay làm thất lạc đồ dùng cá nhân' },
        { id: 'U18_Q22_D', labelVi: 'Thích chia sẻ khao bạn bè, đổi đồ chơi hoặc sớm có ý thức trao đổi mua bán nhỏ' },
        { id: 'U18_Q22_NA', labelVi: 'Cha mẹ giữ hoàn toàn nên chưa thể hiện rõ' },
      ],
      {
        U18_Q22_A: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Phủ', 'Tử Vi', 'Thiên Tướng', 'Lộc Tồn'] },
        U18_Q22_B: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Lương', 'Vũ Khúc'] },
        U18_Q22_C: {
          op: 'or',
          args: [
            { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Phá Quân', 'Thất Sát', 'Địa Không', 'Địa Kiếp'] },
            { op: 'palace_has_sihua', palace: 'Tài Bạch', transforms: ['Hóa Kỵ'] },
          ],
        },
        U18_Q22_D: { op: 'palace_has_any_star', palace: 'Tài Bạch', stars: ['Thái Dương', 'Tham Lang', 'Thiên Đồng', 'Cự Môn'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Trong các chuyến đi du lịch hoặc về quê xa nhà, trẻ phản ứng với môi trường bên ngoài như thế nào?',
      [
        { id: 'U18_Q23_A', labelVi: 'Rất thích đi xa, hào hứng khám phá nơi mới và nhanh làm quen bạn mới' },
        { id: 'U18_Q23_B', labelVi: 'Chỉ thoải mái khi đi cùng đầy đủ người thân quen thuộc, thích về nhà sớm' },
        { id: 'U18_Q23_C', labelVi: 'Dễ say xe hoặc mệt mỏi khi đổi khí hậu nhưng lại hay quan sát ghi nhớ chi tiết' },
        { id: 'U18_Q23_D', labelVi: 'Từng tham gia trại hè, giao lưu tỉnh ngoài hoặc sống xa cha mẹ ngắn hạn từ nhỏ' },
        { id: 'U18_Q23_NA', labelVi: 'Ít đi xa nên chưa có biểu hiện rõ' },
      ],
      {
        U18_Q23_A: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thiên Cơ'] },
        U18_Q23_B: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'] },
        U18_Q23_C: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Cự Môn', 'Đà La', 'Địa Không', 'Vũ Khúc'] },
        U18_Q23_D: { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Liêm Trinh'] },
      },
    ),
    makeQ(
      'RETRODICTIVE_EVENTS',
      'Trong những năm đầu đời của trẻ, tình hình nhà cửa và kinh tế gia đình biến chuyển theo nhịp nào?',
      [
        { id: 'U18_Q24_A', labelVi: 'Tăng trưởng rõ rệt, gia đình mua thêm tài sản hoặc nâng cấp nhà cửa khang trang hơn' },
        { id: 'U18_Q24_B', labelVi: 'Trải qua một đợt thắt chặt, sửa chữa lớn hoặc chuyển đổi chỗ ở đáng nhớ' },
        { id: 'U18_Q24_C', labelVi: 'Duy trì nếp nhà ổn định yên ấm, ít biến động đột ngột suốt nhiều năm' },
        { id: 'U18_Q24_NA', labelVi: 'Không rõ biến chuyển kinh tế – nhà cửa gia đình' },
      ],
      {
        U18_Q24_A: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc', 'Hóa Quyền'] },
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Lộc Tồn', 'Thiên Phủ', 'Thái Âm'] },
          ],
        },
        U18_Q24_B: {
          op: 'or',
          args: [
            { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Kỵ'] },
            { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
            { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Phá Quân', 'Địa Không', 'Địa Kiếp'] },
          ],
        },
        U18_Q24_C: { op: 'otherwise' },
      },
    ),
  ],
};
