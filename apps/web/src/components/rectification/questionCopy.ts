import type { WebRectificationQuestion } from '../../types/viewModels';

interface QuestionCopy {
  promptVi: string;
  labels: Record<string, string>;
}

// Key labels by the full API ID. Option order and the meaning of NA vary by question.
const copyById: Record<string, QuestionCopy> = {
  'RB-U18-01': {
    promptVi: 'Khi cả nhà bàn chuyện học hay sở thích của trẻ, điều gì ảnh hưởng nhất đến lựa chọn?',
    labels: {
      U18_Q1_A: 'Ý thích riêng mà trẻ quyết tâm bảo vệ',
      U18_Q1_B: 'Lời thầy cô hoặc kết quả học tập',
      U18_Q1_C: 'Phần thưởng, chuyến đi hay cơ hội khám phá bên ngoài',
      U18_Q1_D: 'Cảm xúc của người thân hoặc bạn thân nhất',
      U18_Q1_NA: 'Chưa thấy yếu tố nào nổi bật',
    },
  },
  'RB-U18-02': {
    promptVi: 'Gặp bài toán khó hay trò chơi mới, trẻ thường làm gì?',
    labels: {
      U18_Q2_A: 'Đứng ra dẫn nhóm và chia việc cho các bạn',
      U18_Q2_B: 'Lặng lẽ quan sát, đọc hoặc tự suy nghĩ trước khi thử',
      U18_Q2_C: 'Bắt tay làm ngay, thích thử thách và dễ sốt ruột',
      U18_Q2_D: 'Hỏi nhiều, thích khám phá và sáng tạo nghệ thuật',
      U18_Q2_NA: 'Tùy môn, mỗi cách một chút',
    },
  },
  'RB-U18-03': {
    promptVi: 'Ở lớp, trẻ thường chọn bạn và hòa nhập thế nào?',
    labels: {
      U18_Q3_A: 'Chọn bạn kỹ, ít chạy theo số đông',
      U18_Q3_B: 'Hòa nhập nhanh, cách cư xử thay đổi theo nhóm bạn',
      U18_Q3_NA: 'Ở giữa hai kiểu hoặc chưa thấy rõ',
    },
  },
  'RB-U18-04': {
    promptVi: 'Khi thua, bị góp ý hoặc điểm thấp hơn mong đợi, trẻ thường phản ứng ra sao?',
    labels: {
      U18_Q4_A: 'Thu mình, tự trách hoặc ấm ức mãi',
      U18_Q4_B: 'Nổi nóng ngay, phản ứng mạnh hoặc khó nhận lỗi',
      U18_Q4_C: 'Buồn một lát rồi nguôi, ít để bụng',
      U18_Q4_NA: 'Chưa rõ hoặc mỗi lần một khác',
    },
  },
  'RB-U18-05': {
    promptVi: 'Lúc rảnh, trẻ tự chọn cách nào để thư giãn?',
    labels: {
      U18_Q5_A: 'Thích nơi gọn gàng, trò có luật rõ hoặc sinh hoạt cùng gia đình',
      U18_Q5_B: 'Tìm góc yên tĩnh để đọc truyện, mơ mộng hoặc nghe nhạc',
      U18_Q5_C: 'Chạy nhảy, tháo lắp đồ vật hoặc chơi trò thi đấu',
      U18_Q5_D: 'Trò chuyện, tranh luận cùng bạn hoặc thử nhiều sở thích mới',
      U18_Q5_NA: 'Mỗi ngày một khác',
    },
  },
  'RB-U18-06': {
    promptVi: 'Qua nếp sinh hoạt ở nhà, bạn thấy trẻ có tính cách thế nào?',
    labels: {
      U18_Q6_A: 'Mau chán, thích làm khác đi hoặc từng bộc lộ khả năng khá muộn',
      U18_Q6_B: 'Tự trọng, có nguyên tắc, dễ bực khi bị ép vô lý',
      U18_Q6_C: 'Nhẹ nhàng, dễ bảo, biết lựa theo không khí trong nhà',
      U18_Q6_NA: 'Chưa thấy nét tính cách nào nhất quán',
    },
  },
  'RB-U18-07': {
    promptVi: 'Trong nhà, trẻ và anh chị em ruột gắn bó thế nào?',
    labels: {
      U18_Q7_A: 'Là con một hoặc tự lập nhất nhà',
      U18_Q7_B: 'Cách nhau ít nhất 4 tuổi hoặc ít chơi cùng nhau',
      U18_Q7_C: 'Hay dẫn dắt, che chở anh chị em gần tuổi',
      U18_Q7_D: 'Gần tuổi, thân nhau, cùng học và chia sẻ đồ dùng',
      U18_Q7_NA: 'Chưa rõ hoặc không giống các trường hợp trên',
    },
  },
  'RB-U18-08': {
    promptVi: 'Khi trẻ còn nhỏ, công việc và cách dạy con của cha mẹ ra sao?',
    labels: {
      U18_Q8_A: 'Việc hay thay đổi, tự kinh doanh hoặc thường đổi nơi làm',
      U18_Q8_B: 'Làm trong ngành giáo dục, y tế hoặc hành chính ổn định',
      U18_Q8_C: 'Làm kinh doanh, kỹ thuật, tài chính hoặc rất nghiêm chuyện học',
      U18_Q8_D: 'Hiểu tâm lý trẻ, chăm lo tinh thần hoặc được họ hàng giúp nhiều',
      U18_Q8_NA: 'Chưa rõ công việc của cha mẹ',
    },
  },
  'RB-U18-09': {
    promptVi: 'Hằng ngày, trẻ và cha mẹ trò chuyện với nhau thế nào?',
    labels: {
      U18_Q9_A: 'Gần gũi, được nâng đỡ, dễ kể chuyện ở trường',
      U18_Q9_B: 'Hay khắc khẩu, khó hiểu nhau hoặc từng sống xa nhau',
      U18_Q9_C: 'Hòa thuận, ít quấn quýt và hiếm khi căng thẳng',
      U18_Q9_NA: 'Chưa rõ hoặc thay đổi theo từng thời kỳ',
    },
  },
  'RB-U18-10': {
    promptVi: 'Ở trường, mối quan hệ nào của trẻ nổi bật nhất?',
    labels: {
      U18_Q10_A: 'Được thầy cô quý hoặc anh chị đi trước chỉ bảo',
      U18_Q10_B: 'Có nhiều bạn thân, dễ hòa vào sinh hoạt tập thể',
      U18_Q10_C: 'Ít bạn thân, thích chơi riêng hoặc từng xích mích với bạn',
      U18_Q10_D: 'Thân với các bạn học giỏi, rành công nghệ hoặc có kỷ luật',
      U18_Q10_NA: 'Chưa thấy điểm gì nổi bật trong tình bạn',
    },
  },
  'RB-U18-11': {
    promptVi: 'Khi trẻ lớn lên, hai bên nội ngoại thường qua lại thế nào?',
    labels: {
      U18_Q11_A: 'Họ hàng hay sum họp, ông bà sống thọ, trẻ được nâng đỡ',
      U18_Q11_B: 'Gia đình sớm xa quê, ít tụ họp hoặc tự lo mọi việc',
      U18_Q11_C: 'Quan hệ êm thấm, thường gặp nhau dịp lễ Tết',
      U18_Q11_NA: 'Chưa rõ chuyện họ hàng hai bên',
    },
  },
  'RB-U18-12': {
    promptVi: 'Tình bạn thân nhất của trẻ hoặc cuộc sống gia đình gần với mô tả nào?',
    labels: {
      U18_Q12_A: 'Gắn bó, êm ấm và ít xáo trộn',
      U18_Q12_B: 'Cha mẹ hay người chăm sóc khác tính, chênh tuổi nhiều hoặc hay đi xa',
      U18_Q12_C: 'Gia đình từng căng thẳng, hay tranh cãi hoặc có thay đổi lớn',
      U18_Q12_NA: 'Chưa rõ hoặc không tiện nhận xét',
    },
  },
  'RB-U18-13': {
    promptVi: 'Sẹo nhỏ, vết bớt hay vết thương nhẹ trên da trẻ dễ thấy nhất ở đâu?',
    labels: {
      U18_Q13_A: 'Bên trái hoặc ở đầu, trán, mặt',
      U18_Q13_B: 'Bên phải cơ thể',
      U18_Q13_NA: 'Không có dấu rõ hoặc hai bên như nhau',
    },
  },
  'RB-U18-14': {
    promptVi: 'Khi đi khám hoặc kiểm tra sức khỏe ở trường, trẻ được theo dõi nhiều nhất về điều gì?',
    labels: {
      U18_Q14_A: 'Cận, loạn thị sớm hoặc hay đau đầu khi đọc lâu',
      U18_Q14_B: 'Tai mũi họng, dị ứng mũi hoặc viêm phế quản theo mùa',
      U18_Q14_C: 'Biếng ăn, khó tiêu hoặc đau bụng khi đổi món',
      U18_Q14_D: 'Dị ứng da, mẩn ngứa hoặc chấn thương nhẹ khi chơi',
      U18_Q14_NA: 'Trẻ khỏe, hiếm khi phải đi khám',
    },
  },
  'RB-U18-15': {
    promptVi: 'So với bạn cùng tuổi, vóc dáng và nét mặt của trẻ ra sao?',
    labels: {
      U18_Q15_A: 'Chắc khỏe, mặt vuông đầy đặn, dáng đĩnh đạc',
      U18_Q15_B: 'Mảnh mai hoặc cao nhanh, mặt thon dài, cử chỉ linh hoạt',
      U18_Q15_C: 'Mặt tròn, mắt hiền, dễ mũm mĩm',
      U18_Q15_D: 'Nét mặt sắc, mắt lanh lợi, giọng rõ và dứt khoát',
      U18_Q15_NA: 'Vóc dáng bình thường, khó xếp riêng',
    },
  },
  'RB-U18-16': {
    promptVi: 'Khi trời đổi đột ngột hoặc vận động nhiều, trẻ dễ gặp tình trạng nào?',
    labels: {
      U18_Q16_A: 'Dễ nổi rôm, nhiệt miệng, đỏ mặt hoặc chảy máu cam khi nóng',
      U18_Q16_B: 'Dễ lạnh tay chân, nhạy với máy lạnh hoặc ho khi trời lạnh',
      U18_Q16_C: 'Ít bị ảnh hưởng khi trời nóng hay lạnh',
      U18_Q16_NA: 'Chưa rõ trẻ phản ứng thế nào',
    },
  },
  'RB-U18-17': {
    promptVi: 'Những năm đầu đời, trẻ thường ốm hay bị thương thế nào?',
    labels: {
      U18_Q17_A: 'Ít ốm vặt nhưng từng phải khâu, gãy xương hoặc sốt cao bất ngờ',
      U18_Q17_B: 'Ít bị thương nặng nhưng hay dị ứng, viêm mũi hoặc rối loạn tiêu hóa',
      U18_Q17_C: 'Ít bị thương, cũng ít mắc bệnh lặp đi lặp lại',
      U18_Q17_NA: 'Không nhớ rõ',
    },
  },
  'RB-U18-18': {
    promptVi: 'Lần đầu gặp trẻ, mọi người thường nhận xét gì về nét mặt và cử chỉ?',
    labels: {
      U18_Q18_A: 'Thanh tú, cười có duyên hoặc biểu cảm sinh động',
      U18_Q18_B: 'Chững chạc hơn tuổi, ánh mắt sắc hoặc cá tính mạnh',
      U18_Q18_C: 'Nét mặt hài hòa, không quá mềm mại hay sắc cạnh',
      U18_Q18_NA: 'Chưa rõ mọi người nhận xét thế nào',
    },
  },
  'RB-U18-19': {
    promptVi: 'Trong 12 năm đầu đời của trẻ, nơi ở và trường lớp thay đổi thế nào?',
    labels: {
      U18_Q19_A: 'Sống ở một khu vực, chỉ có một lần chuyển cấp hay đổi lớp đáng nhớ',
      U18_Q19_B: 'Ở lâu tại nhà cũ hoặc nhà ông bà, hầu như không chuyển nhà',
      U18_Q19_C: 'Từng chuyển nhà, đổi quận, tỉnh hoặc đổi trường ít nhất một lần',
      U18_Q19_NA: 'Chưa rõ hoặc không có gì nổi bật',
    },
  },
  'RB-U18-20': {
    promptVi: 'Từ lúc tập đi, tập nói đến khi biết tự lo việc hằng ngày, trẻ phát triển thế nào?',
    labels: {
      U18_Q20_A: 'Từ 2–3 tuổi đã lanh lợi, nhanh quen nơi mới',
      U18_Q20_B: 'Tiến bộ đều, sớm thích đọc, vẽ hoặc học chữ',
      U18_Q20_C: 'Từ cấp một đã ngăn nắp, tự giác và có kỷ luật',
      U18_Q20_D: 'Hơi chậm hoặc khó thích nghi ở mẫu giáo, tiến rất nhanh từ cấp một',
      U18_Q20_NA: 'Không có mốc nào khác biệt rõ',
    },
  },
  'RB-U18-21': {
    promptVi: 'Lần đầu được thầy cô khen thưởng, trẻ nổi bật ở môn hay hoạt động nào?',
    labels: {
      U18_Q21_A: 'Toán, tin học, lắp ráp hoặc suy luận',
      U18_Q21_B: 'Văn, ngoại ngữ, thuyết trình hoặc sinh hoạt nhóm',
      U18_Q21_C: 'Thể thao, võ thuật hoặc thi đấu thể lực',
      U18_Q21_D: 'Vẽ, nhạc, thủ công hoặc biểu diễn',
      U18_Q21_NA: 'Học đều hoặc chưa có giải nào nổi bật',
    },
  },
  'RB-U18-22': {
    promptVi: 'Trẻ thường dùng tiền lì xì và giữ đồ riêng thế nào?',
    labels: {
      U18_Q22_A: 'Biết dành dụm, ít làm mất đồ hay tiêu hết tiền ngay',
      U18_Q22_B: 'Mua sách, trò chơi trí tuệ hoặc tính đổi món giá trị hơn',
      U18_Q22_C: 'Tùy hứng tiêu tiền hoặc hay để quên đồ',
      U18_Q22_D: 'Thích khao bạn, đổi đồ chơi hoặc tập mua bán từ sớm',
      U18_Q22_NA: 'Cha mẹ giữ hết nên chưa thấy rõ',
    },
  },
  'RB-U18-23': {
    promptVi: 'Khi đi chơi xa hoặc về quê, trẻ thường thế nào?',
    labels: {
      U18_Q23_A: 'Hào hứng đi xa, khám phá và kết bạn nhanh',
      U18_Q23_B: 'Chỉ thoải mái khi có đủ người thân, thích về nhà sớm',
      U18_Q23_C: 'Dễ say xe hoặc mệt khi đổi khí hậu, nhưng nhớ kỹ nhiều chi tiết',
      U18_Q23_D: 'Từng đi trại hè, giao lưu khác tỉnh hoặc xa cha mẹ ít ngày từ nhỏ',
      U18_Q23_NA: 'Ít đi xa nên chưa rõ',
    },
  },
  'RB-U18-24': {
    promptVi: 'Khi trẻ còn nhỏ, nhà cửa và kinh tế gia đình thay đổi thế nào?',
    labels: {
      U18_Q24_A: 'Khá lên rõ rệt, mua thêm tài sản hoặc sửa nhà khang trang hơn',
      U18_Q24_B: 'Từng phải chi tiêu dè sẻn, sửa sang nhà cửa nhiều hoặc chuyển chỗ ở',
      U18_Q24_C: 'Nhà cửa và kinh tế ổn định suốt nhiều năm',
      U18_Q24_NA: 'Chưa rõ những thay đổi trong gia đình',
    },
  },
  'RB-1824-01': {
    promptVi: 'Ở tuổi 18–24, bạn dành nhiều tâm trí và tiền bạc nhất cho điều gì?',
    labels: {
      Y18_Q1_A: 'Tìm hiểu bản thân, rèn suy nghĩ độc lập và sống theo ý mình',
      Y18_Q1_B: 'Thực tập, lấy chứng chỉ nghề và phấn đấu trong học tập',
      Y18_Q1_C: 'Đi xa, du học, chuyển nơi ở và sớm tự kiếm sống',
      Y18_Q1_D: 'Gắn bó với người yêu và tính chuyện lâu dài',
      Y18_Q1_NA: 'Các mặt khá cân bằng hoặc chưa rõ ưu tiên',
    },
  },
  'RB-1824-02': {
    promptVi: 'Khi làm việc nhóm ở đại học hay lần đầu thực tập, bạn thường làm phần nào?',
    labels: {
      Y18_Q2_A: 'Dẫn nhóm, theo sát tiến độ và đại diện trình bày kết quả',
      Y18_Q2_B: 'Phân tích, viết tài liệu kỹ thuật hoặc lo hậu cần',
      Y18_Q2_C: 'Nhận phần khó nhất, làm nhanh để kịp hạn',
      Y18_Q2_D: 'Thuyết trình, liên hệ bên ngoài, đưa ý tưởng hoặc phản biện',
      Y18_Q2_NA: 'Linh hoạt đảm nhận nhiều vai trò',
    },
  },
  'RB-1824-03': {
    promptVi: 'Sau tuổi 18, điều gì ảnh hưởng nhất đến lần đầu bạn chọn ngành hay chọn nghề?',
    labels: {
      Y18_Q3_A: 'Tôi tự quyết theo điều mình tin dù người thân, bạn bè góp ý khác',
      Y18_Q3_B: 'Tôi chịu ảnh hưởng nhiều từ thầy cô, bạn bè hay xu hướng chung',
      Y18_Q3_NA: 'Tôi cân nhắc cả hai như nhau',
    },
  },
  'RB-1824-04': {
    promptVi: 'Ở tuổi 18–24, bạn thường phản ứng ra sao trước áp lực thi cử, thất bại hay bất hòa?',
    labels: {
      Y18_Q4_A: 'Quá cầu toàn, hay nghi ngờ hoặc suy nghĩ tiêu cực kéo dài',
      Y18_Q4_B: 'Hiếu thắng, dễ nóng giận, vội quyết hoặc cắt đứt quan hệ',
      Y18_Q4_C: 'Khá ôn hòa, biết tự trấn an nên thường sớm bình tâm',
      Y18_Q4_NA: 'Chưa rõ hoặc tùy hoàn cảnh',
    },
  },
  'RB-1824-05': {
    promptVi: 'Sau một đợt học hay làm việc căng thẳng, bạn thường làm gì để lấy lại sức?',
    labels: {
      Y18_Q5_A: 'Sắp xếp lại kế hoạch, về bên gia đình và trở lại nếp quen',
      Y18_Q5_B: 'Ở một mình để đọc sách, nghe nhạc hoặc ngẫm nghĩ',
      Y18_Q5_C: 'Tập luyện, đi xa hoặc tìm thử thách mới để quên mệt',
      Y18_Q5_D: 'Gặp bạn, ăn uống, vui chơi hoặc thường xuyên đổi không khí',
      Y18_Q5_NA: 'Mỗi lần một cách',
    },
  },
  'RB-1824-06': {
    promptVi: 'Ở tuổi đôi mươi, bạn thấy mình gần với tính cách nào nhất?',
    labels: {
      Y18_Q6_A: 'Thích khác biệt, từng mất phương hướng hoặc tự chọn lại con đường đi',
      Y18_Q6_B: 'Thực tế, nhiều tham vọng, rất kỷ luật và khó chịu khi lép vế',
      Y18_Q6_C: 'Thích yên ổn, biết dung hòa để giữ hòa khí',
      Y18_Q6_NA: 'Không nghiêng hẳn về kiểu nào',
    },
  },
  'RB-1824-07': {
    promptVi: 'Hiện nay, bạn tự lập và gắn bó với anh chị em ruột thế nào?',
    labels: {
      Y18_Q7_A: 'Là con một hoặc sớm tự lo tiền bạc và sinh hoạt nhất nhà',
      Y18_Q7_B: 'Chênh nhau nhiều tuổi hoặc mỗi người một hướng riêng',
      Y18_Q7_C: 'Thường đứng ra quyết định hoặc lo việc chung cho anh chị em',
      Y18_Q7_D: 'Gần tuổi, từng giúp nhau chỗ ở hoặc giới thiệu nơi học, chỗ làm',
      Y18_Q7_NA: 'Chưa rõ hoặc không giống trường hợp nào',
    },
  },
  'RB-1824-08': {
    promptVi: 'Từ nhỏ đến lúc bạn trưởng thành, cha mẹ thường định hướng cho bạn thế nào?',
    labels: {
      Y18_Q8_A: 'Năng động, tự bươn chải hoặc công việc hay thay đổi',
      Y18_Q8_B: 'Làm công chức, giáo dục, y tế hoặc giữ nếp nhà ổn định',
      Y18_Q8_C: 'Thẳng tính, có tiếng nói trong nhà và kỳ vọng cao vào thành tích',
      Y18_Q8_D: 'Nhẹ nhàng, hiểu con, tôn trọng lựa chọn riêng và ít ép buộc',
      Y18_Q8_NA: 'Chưa rõ hoặc khó xếp vào một kiểu',
    },
  },
  'RB-1824-09': {
    promptVi: 'Ở tuổi 18–24, bạn và cha mẹ gần gũi nhau thế nào?',
    labels: {
      Y18_Q9_A: 'Dễ trò chuyện, được cha mẹ nâng đỡ cả tiền bạc lẫn tinh thần',
      Y18_Q9_B: 'Hay bất đồng với cha hoặc mẹ, ít tâm sự hoặc sớm tự lập xa nhà',
      Y18_Q9_C: 'Hòa nhã và vẫn có khoảng riêng vừa đủ',
      Y18_Q9_NA: 'Không muốn chia sẻ hoặc chưa rõ',
    },
  },
  'RB-1824-10': {
    promptVi: 'Mối tình nghiêm túc đầu tiên hoặc chuyện yêu đương ở tuổi 18–24 của bạn thế nào?',
    labels: {
      Y18_Q10_A: 'Quen khi học hay đi làm, gắn bó ổn định lâu dài',
      Y18_Q10_B: 'Chênh tuổi, khác hoàn cảnh nhiều hoặc từng yêu xa khác tỉnh, khác nước',
      Y18_Q10_C: 'Lo học và làm, chưa có mối tình nào kéo dài hơn 1 năm',
      Y18_Q10_D: 'Từng chia tay hoặc trải qua cú sốc tình cảm trước tuổi 24',
      Y18_Q10_NA: 'Chưa rõ hoặc không giống trường hợp nào',
    },
  },
  'RB-1824-11': {
    promptVi: 'Bạn có cơ hội thực tập, nhận học bổng hay làm dự án đầu tiên chủ yếu nhờ đâu?',
    labels: {
      Y18_Q11_A: 'Thầy cô, anh chị khóa trên hoặc người cố vấn lớn tuổi',
      Y18_Q11_B: 'Bạn cùng lớp, câu lạc bộ sinh viên hoặc nhóm cùng ngành',
      Y18_Q11_C: 'Tự nộp hồ sơ dự tuyển công khai, không qua giới thiệu',
      Y18_Q11_D: 'Người quen của cha mẹ hoặc họ hàng',
      Y18_Q11_NA: 'Chưa từng thực tập hoặc có nhiều nguồn giúp đỡ',
    },
  },
  'RB-1824-12': {
    promptVi: 'Khi thi cử căng thẳng hay gặp biến cố đầu đời, bạn tìm chỗ dựa tinh thần ở đâu?',
    labels: {
      Y18_Q12_A: 'Gia đình, họ hàng hòa thuận nên tôi dễ tìm được sự động viên',
      Y18_Q12_B: 'Tôi thường tự gánh, nghĩ ngợi nhiều hoặc ít tâm sự với họ hàng',
      Y18_Q12_C: 'Tinh thần khá ổn, tôi dần tự lấy lại cân bằng',
      Y18_Q12_NA: 'Chưa rõ hoặc không nghiêng về cách nào',
    },
  },
  'RB-1824-13': {
    promptVi: 'Sẹo nhỏ, chỗ nhổ răng khôn mọc lệch hoặc chỗ mỏi vai gáy khi học thường ở bên nào?',
    labels: {
      Y18_Q13_A: 'Chủ yếu bên trái hoặc vùng đầu, mặt',
      Y18_Q13_B: 'Chủ yếu ở bên phải',
      Y18_Q13_NA: 'Hai bên như nhau hoặc chưa từng có sẹo hay tiểu phẫu',
    },
  },
  'RB-1824-14': {
    promptVi: 'Ở tuổi 18–24, bạn phải đi khám hoặc theo dõi vấn đề nào thường xuyên nhất?',
    labels: {
      Y18_Q14_A: 'Mất ngủ, đau nửa đầu, căng thẳng hoặc tăng độ cận nhanh',
      Y18_Q14_B: 'Đau dạ dày, trào ngược hoặc khó tiêu khi ăn thất thường',
      Y18_Q14_C: 'Viêm xoang, dị ứng mũi, bệnh đường thở hoặc đau khớp',
      Y18_Q14_D: 'Mụn nội tiết, dị ứng da hoặc chấn thương khớp khi chơi thể thao',
      Y18_Q14_NA: 'Tôi khỏe, hầu như không phải đi khám',
    },
  },
  'RB-1824-15': {
    promptVi: 'Khi mới trưởng thành, vóc dáng và gương mặt bạn có nét gì nổi bật?',
    labels: {
      Y18_Q15_A: 'Vai chắc, mặt vuông hoặc đầy đặn, giọng trầm và điềm tĩnh',
      Y18_Q15_B: 'Mảnh mai hoặc cao gầy, mặt thon dài, mắt linh hoạt',
      Y18_Q15_C: 'Nét mặt tròn mềm, da sáng hoặc dễ tăng cân khi ít vận động',
      Y18_Q15_D: 'Mặt góc cạnh, ánh mắt sâu, biểu cảm rõ khi nói',
      Y18_Q15_NA: 'Dáng cân đối, không có nét nào nổi trội',
    },
  },
  'RB-1824-16': {
    promptVi: 'Sau nhiều ngày thức khuya học hoặc làm việc căng, cơ thể bạn thường phản ứng ra sao?',
    labels: {
      Y18_Q16_A: 'Dễ nổi mụn, nhiệt miệng, rát mắt hoặc tim đập nhanh khi uống cà phê',
      Y18_Q16_B: 'Dễ lạnh chân, nhạy với máy lạnh hoặc mệt lả khi trời ẩm lạnh',
      Y18_Q16_C: 'Ít bị ảnh hưởng bởi nóng hay lạnh',
      Y18_Q16_NA: 'Chưa rõ',
    },
  },
  'RB-1824-17': {
    promptVi: 'Tính đến tuổi 24, bạn từng bị thương, làm tiểu phẫu hay mắc bệnh dai dẳng thế nào?',
    labels: {
      Y18_Q17_A: 'Từng phải khâu, gãy hoặc rạn xương, làm tiểu phẫu hay va chạm nhẹ',
      Y18_Q17_B: 'Không bị thương nặng nhưng hay tái phát bệnh xoang, dạ dày hoặc dị ứng',
      Y18_Q17_C: 'Ít bị thương, cũng ít gặp triệu chứng kéo dài hay tái phát',
      Y18_Q17_NA: 'Không nhớ rõ',
    },
  },
  'RB-1824-18': {
    promptVi: 'Khi mới gặp ở đại học hay buổi phỏng vấn, người khác thường nhận xét bạn thế nào?',
    labels: {
      Y18_Q18_A: 'Nhã nhặn, dễ gần, có duyên hoặc có nét thư sinh, nghệ sĩ',
      Y18_Q18_B: 'Nghiêm nghị, ánh mắt sắc lạnh hoặc có vẻ khó gần',
      Y18_Q18_C: 'Bình dị, hài hòa, không quá mềm mại hay sắc lạnh',
      Y18_Q18_NA: 'Chưa rõ ấn tượng của người mới gặp',
    },
  },
  'RB-1824-19': {
    promptVi: 'Từ năm 18 tuổi đến nay, việc học và nơi ở của bạn thay đổi thế nào?',
    labels: {
      Y18_Q19_A: 'Theo ngành đã chọn từ đầu, có một kỳ thi quyết định',
      Y18_Q19_B: 'Học và làm gần nhà hoặc thích ổn định, ít chuyển đi',
      Y18_Q19_C: 'Đi tỉnh khác hay ra nước ngoài năm 18 tuổi, hoặc tự đổi ngành',
      Y18_Q19_NA: 'Đi theo hướng khác hoặc chưa rõ',
    },
  },
  'RB-1824-20': {
    promptVi: 'Khi mới tự lập hoặc bắt đầu có thành tích học tập, bạn tiến bộ thế nào?',
    labels: {
      Y18_Q20_A: 'Tiến nhanh từ sớm, dễ thích nghi và tự xoay xở',
      Y18_Q20_B: 'Học sâu từng bước, càng học lên cao càng vững',
      Y18_Q20_C: 'Có kỷ luật, sớm giỏi một chuyên môn hoặc kỹ năng nghề',
      Y18_Q20_D: 'Khởi đầu chậm hoặc thử nhiều cách rồi tiến nhanh sau tuổi 20',
      Y18_Q20_NA: 'Tiến đều, không có lúc nào thay đổi rõ',
    },
  },
  'RB-1824-21': {
    promptVi: 'Ở tuổi 18–24, khoản tiền đáng kể đầu tiên bạn kiếm được hoặc ngành bạn học thuộc lĩnh vực nào?',
    labels: {
      Y18_Q21_A: 'Nghiên cứu, lập trình, phân tích dữ liệu hoặc tự nhận việc từ xa',
      Y18_Q21_B: 'Dạy học, gia sư, biên tập, thiết kế hoặc trợ giảng',
      Y18_Q21_C: 'Kinh doanh, truyền thông, tổ chức sự kiện hoặc bán hàng',
      Y18_Q21_D: 'Vận hành kỹ thuật, tài chính, kế toán hoặc thực tập ở doanh nghiệp',
      Y18_Q21_NA: 'Chưa đi làm hoặc làm nhiều việc khó phân nhóm',
    },
  },
  'RB-1824-22': {
    promptVi: 'Ở tuổi 18–24, bạn quản lý tiền sinh hoạt và tiết kiệm ra sao?',
    labels: {
      Y18_Q22_A: 'Đã đều đặn để dành hoặc đầu tư nhỏ từ thời đại học',
      Y18_Q22_B: 'Từng hụt một khoản đáng nhớ vì mua tùy hứng, cho vay hoặc thử đầu tư',
      Y18_Q22_C: 'Mỗi tháng vừa đủ tiêu, chưa có thay đổi lớn',
      Y18_Q22_NA: 'Chưa tự quản lý tiền riêng',
    },
  },
  'RB-1824-23': {
    promptVi: 'Khi học hay làm việc xa nơi sinh, bạn thích nghi ra sao?',
    labels: {
      Y18_Q23_A: 'Thích đi đây đó, nhanh quen nhiều người, dễ tìm cơ hội xa quê',
      Y18_Q23_B: 'Thích chỗ ở và nếp sống quen thuộc, ít đổi môi trường',
      Y18_Q23_C: 'Hay gặp cạnh tranh gay gắt hoặc phải tự bươn chải',
      Y18_Q23_NA: 'Không nghiêng bên nào hoặc chưa từng sống xa nơi sinh',
    },
  },
  'RB-1824-24': {
    promptVi: 'Hiện bạn ở cách gia đình bao xa và chỗ ở có ổn định không?',
    labels: {
      Y18_Q24_A: 'Ở chung hoặc cùng thành phố, nhà cửa gia đình ổn định',
      Y18_Q24_B: 'Ở trọ, ký túc xá xa nhà hoặc đã chuyển nhiều lần trong vài năm qua',
      Y18_Q24_C: 'Cách nhà không quá xa, đi về đều và ít thay đổi',
      Y18_Q24_NA: 'Chưa rõ về chỗ ở',
    },
  },
  'RB-2540-01': {
    promptVi: 'Ở tuổi 25–40, điều gì định hình con người bạn rõ nhất?',
    labels: {
      M25_Q1_A: 'Tự làm chủ nếp sống, chăm lo tinh thần và sức khỏe',
      M25_Q1_B: 'Khẳng định vai trò quản lý, chuyên môn và dấu ấn nghề nghiệp',
      M25_Q1_C: 'Mở rộng kinh doanh, tích lũy tài sản và đi xa tìm thị trường',
      M25_Q1_D: 'Vun đắp hôn nhân và dành thời gian cho gia đình nhỏ',
      M25_Q1_NA: 'Các mặt trong đời sống khá cân bằng',
    },
  },
  'RB-2540-02': {
    promptVi: 'Khi dẫn dắt dự án hay quyết định việc lớn trong nghề, bạn thường làm thế nào?',
    labels: {
      M25_Q2_A: 'Đứng ra chịu trách nhiệm, điều phối chung và lập quy trình',
      M25_Q2_B: 'Âm thầm tính đường dài, cân nhắc kỹ rủi ro trước khi làm',
      M25_Q2_C: 'Quyết nhanh, dám đánh đổi để tiến xa, dễ chán việc lặp lại',
      M25_Q2_D: 'Mở rộng quan hệ, khéo trò chuyện và thuyết phục mọi người',
      M25_Q2_NA: 'Tùy nơi làm việc mà chọn cách khác nhau',
    },
  },
  'RB-2540-03': {
    promptVi: 'Ở tuổi 25–40, điều gì thường khiến bạn đổi việc hoặc thăng chức?',
    labels: {
      M25_Q3_A: 'Tôi chủ động tính trước và làm theo nguyên tắc của mình',
      M25_Q3_B: 'Lời mời từ sếp cũ, đối tác hoặc thay đổi trên thị trường',
      M25_Q3_NA: 'Hai yếu tố có ảnh hưởng ngang nhau',
    },
  },
  'RB-2540-04': {
    promptVi: 'Khi công việc gặp khủng hoảng hoặc bị chèn ép ở chỗ làm, bạn thường phản ứng ra sao?',
    labels: {
      M25_Q4_A: 'Ôm việc một mình, nghi ngại đồng nghiệp, nghĩ nhiều đến kiệt sức',
      M25_Q4_B: 'Đối đầu thẳng thắn hoặc quyết nghỉ việc khi bị chạm tự ái',
      M25_Q4_C: 'Bình tĩnh dàn xếp, hiếm khi căng thẳng đến mức mất ngủ kéo dài',
      M25_Q4_NA: 'Mỗi lần tôi phản ứng một khác',
    },
  },
  'RB-2540-05': {
    promptVi: 'Ở tuổi 25–40, điều gì giúp bạn giải tỏa căng thẳng?',
    labels: {
      M25_Q5_A: 'Nếp sống ổn định, gia đình ấm êm và nguyên tắc sống rõ ràng',
      M25_Q5_B: 'Có chỗ yên tĩnh để đọc, thiền hoặc ngẫm nghĩ một mình',
      M25_Q5_C: 'Luôn nghĩ đến mục tiêu mới, càng bận theo đuổi càng thấy khỏe',
      M25_Q5_D: 'Trò chuyện, đi du lịch, thưởng thức nghệ thuật hoặc món ngon',
      M25_Q5_NA: 'Không có cách nào nổi trội',
    },
  },
  'RB-2540-06': {
    promptVi: 'Từ năm 25 tuổi đến nay, người thân nhận xét điều gì đúng nhất về bạn?',
    labels: {
      M25_Q6_A: 'Từng chững lại hoặc phải bỏ nếp cũ mới tìm được hướng đi',
      M25_Q6_B: 'Ngay thẳng, tiêu chuẩn cao, tự chủ và ít thích nhờ vả',
      M25_Q6_C: 'Ôn hòa, biết nhường một bước để giữ hòa khí lâu dài',
      M25_Q6_NA: 'Không nhớ rõ',
    },
  },
  'RB-2540-07': {
    promptVi: 'Khi gia đình có việc chung, bạn và anh chị em ruột thường chia nhau lo thế nào?',
    labels: {
      M25_Q7_A: 'Tôi là con một hoặc tự lo hết việc chăm sóc cha mẹ',
      M25_Q7_B: 'Tiền bạc riêng biệt, ít làm ăn hay sinh hoạt cùng nhau',
      M25_Q7_C: 'Tôi quyết định chính về việc lớn và tài sản chung trong nhà',
      M25_Q7_D: 'Gắn bó, từng góp vốn cùng làm ăn hoặc đỡ đần việc nhà cho nhau',
      M25_Q7_NA: 'Chưa rõ hoặc gia đình có hoàn cảnh khác',
    },
  },
  'RB-2540-08': {
    promptVi: 'Ở tuổi 25–40, chuyện lập gia đình và hôn nhân của bạn diễn ra thế nào?',
    labels: {
      M25_Q8_A: 'Kết hôn sau tuổi 29 hoặc tình cảm từng gặp thử thách lớn',
      M25_Q8_B: 'Kết hôn thuận lợi, bạn đời giúp nhiều về công việc và kinh tế',
      M25_Q8_C: 'Chủ động sống độc thân hoặc chuyện tình cảm diễn ra êm đềm',
      M25_Q8_NA: 'Không muốn chia sẻ hoặc chưa rõ',
    },
  },
  'RB-2540-09': {
    promptVi: 'Khi lập nghiệp và xây dựng gia đình, bạn và cha mẹ gắn bó thế nào?',
    labels: {
      M25_Q9_A: 'Cha mẹ khỏe, thường động viên hoặc giúp tôi có vốn liếng lập nghiệp',
      M25_Q9_B: 'Hay bất đồng, sớm sống xa nhau hoặc sớm phải lo sức khỏe cha mẹ',
      M25_Q9_C: 'Hòa thuận, tôn trọng cuộc sống riêng và đều đặn thăm hỏi',
      M25_Q9_NA: 'Chưa rõ hoặc không tiện chia sẻ',
    },
  },
  'RB-2540-10': {
    promptVi: 'Ở tuổi 25–40, chuyện con cái hoặc dự định sinh con của bạn ra sao?',
    labels: {
      M25_Q10_A: 'Có từ hai con trở lên khá thuận lợi, nhà cửa rộn ràng',
      M25_Q10_B: 'Có một con nhỏ, dành nhiều tâm sức cho việc học của con',
      M25_Q10_C: 'Chọn sinh con sau tuổi 30 hoặc từng cần hỗ trợ y tế để có con',
      M25_Q10_D: 'Chưa có con để tập trung cho công việc và tích lũy',
      M25_Q10_NA: 'Không áp dụng hoặc chưa muốn chia sẻ',
    },
  },
  'RB-2540-11': {
    promptVi: 'Ở tuổi 25–40, bạn thường gặp điều gì khi làm cùng đồng nghiệp hay đối tác?',
    labels: {
      M25_Q11_A: 'Có cộng sự hoặc nhân viên gắn bó nhiều năm, giúp việc đắc lực',
      M25_Q11_B: 'Từng mất tiền hoặc công sức vì đối tác, bạn bè thất hứa',
      M25_Q11_C: 'Làm độc lập, hợp đồng rõ ràng, ít vướng bất hòa ở chỗ làm',
      M25_Q11_NA: 'Chưa có trải nghiệm nào đáng kể',
    },
  },
  'RB-2540-12': {
    promptVi: 'Công việc và nếp sống của cha mẹ khi bạn lớn lên có gì nổi bật?',
    labels: {
      M25_Q12_A: 'Cha mẹ tự kinh doanh, bươn chải nhiều hoặc gia cảnh từng thay đổi lớn',
      M25_Q12_B: 'Cha mẹ làm công chức, giáo dục, y tế hoặc giữ nếp nhà nhiều năm',
      M25_Q12_C: 'Cha mẹ nghiêm về tiền bạc, kỹ thuật và đòi hỏi con tự lập',
      M25_Q12_D: 'Gia đình tình cảm, nhẹ nhàng, ít áp đặt chuyện chọn nghề',
      M25_Q12_NA: 'Không nhớ rõ',
    },
  },
  'RB-2540-13': {
    promptVi: 'Chỗ bị thương khi chơi thể thao, từng tiểu phẫu hoặc hay đau cơ khớp thường ở bên nào?',
    labels: {
      M25_Q13_A: 'Chủ yếu bên trái hoặc vùng đầu, mặt',
      M25_Q13_B: 'Chủ yếu ở bên phải',
      M25_Q13_NA: 'Hai bên như nhau hoặc chưa từng tiểu phẫu hay bị thương đáng kể',
    },
  },
  'RB-2540-14': {
    promptVi: 'Những lần khám định kỳ gần đây, bác sĩ dặn bạn chú ý theo dõi điều gì nhất?',
    labels: {
      M25_Q14_A: 'Mỡ máu, men gan, đường huyết hoặc cân nặng',
      M25_Q14_B: 'Dạ dày, trào ngược hoặc hội chứng ruột kích thích',
      M25_Q14_C: 'Thoái hóa cột sống cổ, thắt lưng hoặc bệnh đường thở, xoang mũi',
      M25_Q14_D: 'Huyết áp thất thường, thị lực, giấc ngủ hoặc tuyến giáp',
      M25_Q14_NA: 'Các chỉ số đều trong giới hạn bình thường',
    },
  },
  'RB-2540-15': {
    promptVi: 'Ở tuổi 25–40, vóc dáng và vẻ ngoài của bạn gần với mô tả nào?',
    labels: {
      M25_Q15_A: 'Dáng đầy đặn, chắc chắn, mặt vuông đầy, trông đáng tin',
      M25_Q15_B: 'Thon gọn hoặc cao mảnh, mặt thon dài, cử chỉ nhanh nhẹn',
      M25_Q15_C: 'Mặt tròn hiền, da sáng mềm, dễ tăng cân khi ngồi nhiều',
      M25_Q15_D: 'Mặt góc cạnh, ánh mắt mạnh mẽ, nhìn thẳng, giọng dứt khoát',
      M25_Q15_NA: 'Dáng người trung bình, không có nét riêng nổi bật',
    },
  },
  'RB-2540-16': {
    promptVi: 'Sau nhiều tuần làm việc quá sức, bạn thường thấy cơ thể thay đổi thế nào?',
    labels: {
      M25_Q16_A: 'Dễ nóng bừng mặt, khô mắt, nhiệt miệng hoặc hồi hộp, tim đập nhanh',
      M25_Q16_B: 'Dễ lạnh chân, mỏi lưng, nhạy với máy lạnh, uể oải khi trời ẩm',
      M25_Q16_C: 'Ít thấy phản ứng rõ với nóng hay lạnh',
      M25_Q16_NA: 'Chưa rõ',
    },
  },
  'RB-2540-17': {
    promptVi: 'Từ trước đến nay, bạn thường gặp vấn đề sức khỏe nào?',
    labels: {
      M25_Q17_A: 'Từng mổ nhỏ, bị thương ở xương khớp hoặc có vết sẹo đáng nhớ',
      M25_Q17_B: 'Ít đột ngột đổ bệnh nhưng có bệnh dai dẳng phải đổi nếp sống lâu dài',
      M25_Q17_C: 'Sức khỏe ổn định, hiếm khi cần can thiệp y tế lớn',
      M25_Q17_NA: 'Không nhớ rõ',
    },
  },
  'RB-2540-18': {
    promptVi: 'Khi mới gặp, đối tác hay khách hàng thường có ấn tượng gì về bạn?',
    labels: {
      M25_Q18_A: 'Lịch thiệp, dễ mến, trông trẻ hơn tuổi hoặc nói chuyện có duyên',
      M25_Q18_B: 'Sắc sảo, nghiêm nghị, có uy hoặc khó đoán',
      M25_Q18_C: 'Điềm đạm, không quá mềm mỏng hay gai góc',
      M25_Q18_NA: 'Chưa rõ người khác nhận xét thế nào',
    },
  },
  'RB-2540-19': {
    promptVi: 'Từ tuổi 25, nơi làm việc và chuyên môn chính của bạn thay đổi thế nào?',
    labels: {
      M25_Q19_A: 'Theo sâu một chuyên môn, có những năm thăng tiến rõ rệt',
      M25_Q19_B: 'Làm lâu dài ở một nơi, rất ít chuyển nhà',
      M25_Q19_C: 'Từng chuyển nơi lập nghiệp cách ít nhất 30 km hoặc liên tục đi công tác',
      M25_Q19_NA: 'Đi theo hướng khác hoặc chưa rõ',
    },
  },
  'RB-2540-20': {
    promptVi: 'Từ tuổi 22 đến nay, công việc và thu nhập của bạn tiến triển ra sao?',
    labels: {
      M25_Q20_A: 'Nhanh bắt nhịp công việc, sớm kiếm tiền và tự lập khi ra trường',
      M25_Q20_B: 'Càng có kinh nghiệm, công việc và thu nhập càng vững',
      M25_Q20_C: 'Làm việc bài bản, sớm nổi bật trong quản lý hoặc kỹ thuật',
      M25_Q20_D: 'Tuổi 22–26 còn loay hoay, đến khoảng 27–30 tuổi mới tiến nhanh',
      M25_Q20_NA: 'Tiến đều, không có mốc thay đổi rõ',
    },
  },
  'RB-2540-21': {
    promptVi: 'Ở tuổi 25–40, công việc nào để lại dấu ấn lớn nhất với bạn?',
    labels: {
      M25_Q21_A: 'Quản lý nhóm, điều hành cơ quan hoặc giữ chức vụ quản lý',
      M25_Q21_B: 'Kỹ thuật, nghiên cứu, lập kế hoạch, giáo dục, y tế, tài chính kế toán',
      M25_Q21_C: 'Mở hướng kinh doanh, tổ chức lại dự án hoặc chuyển hẳn sang ngành khác',
      M25_Q21_D: 'Truyền thông, đàm phán, tư vấn luật, sáng tạo hoặc văn hóa',
      M25_Q21_NA: 'Công việc ổn định, khó xếp riêng vào nhóm nào',
    },
  },
  'RB-2540-22': {
    promptVi: 'Ở tuổi 25–40, thu nhập chính của bạn đến từ đâu?',
    labels: {
      M25_Q22_A: 'Lương chuyên môn, quản lý, công chức hoặc phụ cấp chức vụ',
      M25_Q22_B: 'Hoa hồng, việc kinh doanh riêng hoặc buôn bán tự do',
      M25_Q22_C: 'Tư vấn chuyên môn, dạy học, tiền bản quyền hoặc thiết kế',
      M25_Q22_D: 'Lương cùng tiền đầu tư tài sản, nhà đất hoặc chứng khoán',
      M25_Q22_NA: 'Nhiều nguồn thay đổi thường xuyên',
    },
  },
  'RB-2540-23': {
    promptVi: 'Ở tuổi 25–40, bạn đi công tác xa hay làm việc với khách ngoài tỉnh, ngoài nước thế nào?',
    labels: {
      M25_Q23_A: 'Thường đi xa, tìm khách ngoài địa phương hoặc làm việc với nước ngoài',
      M25_Q23_B: 'Làm ổn định ở một nơi, rất ít đi công tác xa',
      M25_Q23_C: 'Khi đi xa hay giao dịch bên ngoài, thường phải tự lo và cạnh tranh nhiều',
      M25_Q23_NA: 'Tần suất vừa phải, tùy từng năm',
    },
  },
  'RB-2540-24': {
    promptVi: 'Lần đầu đứng tên nhà, đất hoặc tài sản lớn, bạn có được tài sản ấy bằng cách nào?',
    labels: {
      M25_Q24_A: 'Tự dành dụm mua trước tuổi 30 hoặc sau một thương vụ thành công lớn',
      M25_Q24_B: 'Được gia đình hỗ trợ một phần vốn hoặc thừa kế đất',
      M25_Q24_C: 'Sau tuổi 30 mới ổn định chỗ ở bằng cách vay ngân hàng trả góp',
      M25_Q24_D: 'Chưa đứng tên nhà đất hoặc chọn thuê nhà để dành vốn đầu tư',
      M25_Q24_NA: 'Chưa rõ hoặc trường hợp khác',
    },
  },
  'RB-41P-01': {
    promptVi: 'Từ tuổi trung niên, điều gì ảnh hưởng nhất đến sự bình yên và những quyết định của bạn?',
    labels: {
      S41_Q1_A: 'Tinh thần thư thái, chăm sóc sức khỏe và sống theo điều mình tin',
      S41_Q1_B: 'Uy tín trong nghề, vai trò dẫn dắt hoặc cố vấn chuyên môn',
      S41_Q1_C: 'Quản lý tài sản, làm ăn với bên ngoài hoặc đi lại giữa nhiều nơi',
      S41_Q1_D: 'Hòa thuận với bạn đời và được quây quần bên gia đình nhỏ',
      S41_Q1_NA: 'Các mặt trong đời sống khá cân bằng',
    },
  },
  'RB-41P-02': {
    promptVi: 'Nhìn lại hơn 40 năm qua, bạn thường thu xếp việc đời theo cách nào?',
    labels: {
      S41_Q2_A: 'Chững chạc, thích nắm việc chính và giữ kỷ cương',
      S41_Q2_B: 'Trầm tính, luôn cân nhắc kỹ thiệt hơn trước khi làm',
      S41_Q2_C: 'Táo bạo, chịu được sóng gió và dám gây dựng lại khi cần',
      S41_Q2_D: 'Khéo nói, từng trải, quý tự do và biết tận hưởng cuộc sống',
      S41_Q2_NA: 'Tôi dung hòa nhiều nét tính cách',
    },
  },
  'RB-41P-03': {
    promptVi: 'Khi đổi nghề, lập nghiệp hay chọn nơi ở lâu dài, bạn thường quyết định thế nào?',
    labels: {
      S41_Q3_A: 'Theo hướng đã tự chọn, ít đổi ý dù hoàn cảnh thay đổi',
      S41_Q3_B: 'Linh hoạt đổi hướng theo thời thế và cơ hội bên ngoài',
      S41_Q3_NA: 'Tùy từng giai đoạn, không nghiêng hẳn bên nào',
    },
  },
  'RB-41P-04': {
    promptVi: 'Ở tuổi trung niên, bạn phản ứng ra sao khi gặp khó khăn về gia đình, tiền bạc hay công việc?',
    labels: {
      S41_Q4_A: 'Hay lo xa, giữ trong lòng, nghĩ nhiều đến mất ngủ',
      S41_Q4_B: 'Khó đổi ý, dễ gắt khi nghe ý kiến trái chiều hoặc sốt ruột với người chậm',
      S41_Q4_C: 'Khá bình tĩnh, nhìn thoáng và ít giữ phiền muộn trong lòng',
      S41_Q4_NA: 'Chưa rõ mình thường phản ứng thế nào',
    },
  },
  'RB-41P-05': {
    promptVi: 'Sau tuổi 40, ngoài việc gia đình, bạn thích dành thời gian cho điều gì?',
    labels: {
      S41_Q5_A: 'Việc cộng đồng, hội đồng hương, thiện nguyện hoặc dìu dắt lớp trẻ',
      S41_Q5_B: 'Ở nhà đọc sách, tập dưỡng sinh hoặc suy ngẫm về tâm linh',
      S41_Q5_C: 'Vẫn bận làm việc, đầu tư, theo đuổi mục tiêu lớn, khó ngồi yên',
      S41_Q5_D: 'Gặp bạn cũ, đi du lịch và giữ quan hệ rộng',
      S41_Q5_NA: 'Tham gia vừa phải, tùy từng dịp',
    },
  },
  'RB-41P-06': {
    promptVi: 'Nhìn lại những năm đã qua, bạn thấy mình trưởng thành thế nào?',
    labels: {
      S41_Q6_A: 'Thời trẻ nhiều trắc trở hoặc từng làm lại từ đầu, đến trung niên mới vững',
      S41_Q6_B: 'Sống có nguyên tắc, rất tự lập và chủ động quyết định việc lớn',
      S41_Q6_C: 'Ôn hòa, thích ổn định lâu dài hơn mạo hiểm hay đối đầu',
      S41_Q6_NA: 'Không thấy mình nghiêng hẳn về cách nào',
    },
  },
  'RB-41P-07': {
    promptVi: 'Ở tuổi trung niên, bạn và anh chị em ruột gắn bó và lo việc nhà thế nào?',
    labels: {
      S41_Q7_A: 'Tôi là con một hoặc tự lo phần lớn việc thờ cúng, chăm sóc cha mẹ',
      S41_Q7_B: 'Sống xa nhau hoặc tách hẳn chuyện tiền bạc suốt nhiều chục năm',
      S41_Q7_C: 'Tôi là trưởng họ hoặc đứng ra thu xếp khi cả họ có việc lớn',
      S41_Q7_D: 'Anh chị em thuận hòa, giúp nhau qua nhiều chuyện khó về tiền bạc và gia đình',
      S41_Q7_NA: 'Gia đình tôi có hoàn cảnh khác',
    },
  },
  'RB-41P-08': {
    promptVi: 'Qua tuổi 40, nhìn lại chuyện hôn nhân, bạn thấy trường hợp nào gần với mình nhất?',
    labels: {
      S41_Q8_A: 'Vợ chồng chung sống thủy chung trên 15 năm, ít sóng gió lớn',
      S41_Q8_B: 'Vợ chồng cùng làm ăn hoặc bạn đời là chỗ dựa vững về kinh tế',
      S41_Q8_C: 'Từng sống xa nhau lâu ngày, chia ly hoặc kết hôn lần nữa',
      S41_Q8_D: 'Kết hôn sau tuổi 33 hoặc chọn sống độc thân tự lập lâu dài',
      S41_Q8_NA: 'Hoàn cảnh khác hoặc không tiện chia sẻ',
    },
  },
  'RB-41P-09': {
    promptVi: 'Sức khỏe và tuổi thọ của cha mẹ bạn gần với trường hợp nào?',
    labels: {
      S41_Q9_A: 'Cả hai đều khỏe, sống trên 75 tuổi và ít mắc bệnh nặng kéo dài',
      S41_Q9_B: 'Cha hoặc mẹ từng gặp vấn đề sức khỏe lớn trước khi tôi tròn 30 tuổi',
      S41_Q9_C: 'Sức khỏe cha mẹ ở mức trung bình, sau tuổi 65 mới có bệnh tuổi già',
      S41_Q9_NA: 'Chưa rõ hoặc không tiện chia sẻ',
    },
  },
  'RB-41P-10': {
    promptVi: 'Khi lớn lên, các con bạn sống gần gũi với cha mẹ thế nào?',
    labels: {
      S41_Q10_A: 'Con rất tự lập, sớm đi học hoặc lập nghiệp xa nhà',
      S41_Q10_B: 'Con hiền hòa, sống gần cha mẹ và thường về sum họp',
      S41_Q10_C: 'Tôi không có con hoặc các con không nghiêng hẳn về hai kiểu trên',
      S41_Q10_NA: 'Không muốn chia sẻ hoặc chưa rõ',
    },
  },
  'RB-41P-11': {
    promptVi: 'Ở tuổi trung niên, quan hệ của bạn với bạn bè và người cùng làm việc ra sao?',
    labels: {
      S41_Q11_A: 'Có cộng sự, học trò hoặc bạn thân đáng tin, giúp đỡ bền bỉ nhiều năm',
      S41_Q11_B: 'Từng chịu thiệt vì tin nhầm bạn hay đối tác nên dần ít giao du',
      S41_Q11_C: 'Giữ phép lịch sự, rõ ràng về quyền lợi, ít vướng bất hòa sâu sắc',
      S41_Q11_NA: 'Chưa rõ hoặc không có chuyện gì nổi bật',
    },
  },
  'RB-41P-12': {
    promptVi: 'Khi bạn còn niên thiếu, cha mẹ gây dựng cuộc sống và giữ nếp nhà thế nào?',
    labels: {
      S41_Q12_A: 'Tự kinh doanh, nhiều thăng trầm hoặc từng xa quê lập nghiệp',
      S41_Q12_B: 'Làm công chức, giáo dục, y tế hoặc giữ nếp nhà ổn định lâu năm',
      S41_Q12_C: 'Rất nghiêm, trọng kỷ luật, chữ tín và tay nghề vững',
      S41_Q12_D: 'Sống tình cảm, ít ép con theo ý cha mẹ',
      S41_Q12_NA: 'Không nhớ rõ',
    },
  },
  'RB-41P-13': {
    promptVi: 'Vết mổ, vết sẹo hoặc chỗ đau khớp lâu ngày của bạn rõ nhất ở đâu?',
    labels: {
      S41_Q13_A: 'Chủ yếu bên trái hoặc vùng đầu, mặt',
      S41_Q13_B: 'Chủ yếu ở bên phải',
      S41_Q13_NA: 'Không có sẹo mổ hoặc không thấy đau lệch hẳn bên nào',
    },
  },
  'RB-41P-14': {
    promptVi: 'Sau tuổi 40, bạn cần theo dõi định kỳ vấn đề sức khỏe lâu dài nào nhất?',
    labels: {
      S41_Q14_A: 'Tim mạch, huyết áp, đục thủy tinh thể hoặc lão thị sớm',
      S41_Q14_B: 'Đường huyết, mỡ máu, gan nhiễm mỡ, chuyển hóa hoặc nội tiết',
      S41_Q14_C: 'Xương khớp, thoái hóa cột sống hoặc bệnh đường thở theo mùa',
      S41_Q14_D: 'Dạ dày, đường ruột hoặc rối loạn giấc ngủ do thần kinh',
      S41_Q14_NA: 'Chưa có bệnh mạn tính nào cần uống thuốc thường xuyên',
    },
  },
  'RB-41P-15': {
    promptVi: 'Khi bước vào tuổi trung niên, dáng người và gương mặt bạn ra sao?',
    labels: {
      S41_Q15_A: 'Dáng đậm, vẻ uy nghi, mặt vuông đầy, giọng trầm ấm và vang',
      S41_Q15_B: 'Dáng gọn, thanh mảnh, ít tăng cân, mặt dài và sáng',
      S41_Q15_C: 'Mặt tròn đầy, hiền hậu, dễ tăng cân ở tuổi trung niên',
      S41_Q15_D: 'Nét mặt sắc, mắt sáng và mạnh mẽ, cử chỉ dứt khoát',
      S41_Q15_NA: 'Dáng cân đối, không có gì khác biệt',
    },
  },
  'RB-41P-16': {
    promptVi: 'Sau tuổi 40, bạn thường thấy cơ thể phản ứng ra sao với nóng lạnh?',
    labels: {
      S41_Q16_A: 'Dễ nóng mặt, khô mắt hoặc tăng huyết áp khi mệt hay trời nóng',
      S41_Q16_B: 'Hay lạnh chân, nhạy với gió lạnh, ê lưng mỏi gối lúc giao mùa',
      S41_Q16_C: 'Ít nhạy cảm với thời tiết nóng hay lạnh',
      S41_Q16_NA: 'Chưa rõ',
    },
  },
  'RB-41P-17': {
    promptVi: 'Trong hơn 40 năm qua, bạn từng cần điều trị ở mức nào?',
    labels: {
      S41_Q17_A: 'Từng phẫu thuật, khâu vết thương lớn hoặc bị chấn thương xương khớp',
      S41_Q17_B: 'Ít phải mổ nhưng có bệnh mạn tính cần uống thuốc hoặc dưỡng sức lâu dài',
      S41_Q17_C: 'Sức khỏe tốt, ít khi phải nhập viện hoặc điều trị lâu ngày',
      S41_Q17_NA: 'Không nhớ rõ',
    },
  },
  'RB-41P-18': {
    promptVi: 'Người trẻ hoặc đối tác mới thường có ấn tượng gì khi gặp bạn?',
    labels: {
      S41_Q18_A: 'Trông trẻ hơn tuổi, nhã nhặn, hiền hòa và dễ mến',
      S41_Q18_B: 'Uy nghiêm, sắc sảo, khiến người khác nể hoặc có cá tính mạnh',
      S41_Q18_C: 'Giản dị, không quá nghiêm nghị hay mềm mỏng',
      S41_Q18_NA: 'Chưa rõ ấn tượng của họ',
    },
  },
  'RB-41P-19': {
    promptVi: 'Trong hơn 20 năm lập nghiệp, công việc và nơi ở của bạn thay đổi thế nào?',
    labels: {
      S41_Q19_A: 'Theo một nghề chính, có 1–2 lần thăng tiến tạo dựng tên tuổi',
      S41_Q19_B: 'Gắn bó với quê nhà hoặc một thành phố, hầu như không chuyển vùng',
      S41_Q19_C: 'Xa quê lập nghiệp, nhiều lần chuyển tỉnh hoặc đi làm ở nhiều vùng',
      S41_Q19_NA: 'Nhiều chặng khác nhau, khó chọn một kiểu',
    },
  },
  'RB-41P-20': {
    promptVi: 'Nhìn lại chặng đường đã qua, bạn bắt đầu đứng vững và tiến xa từ khi nào?',
    labels: {
      S41_Q20_A: 'Sớm nắm bắt cơ hội, đã tự lập vững vàng trước tuổi 28',
      S41_Q20_B: 'Từng bước tích lũy chuyên môn và uy tín qua từng thập kỷ',
      S41_Q20_C: 'Khoảng tuổi 30 đã có chỗ đứng nhờ kỷ luật và chuyên môn',
      S41_Q20_D: 'Thời trẻ gặp nhiều khó khăn, từ trung niên mới đạt thành tựu lớn',
      S41_Q20_NA: 'Tiến đều, không có mốc rõ rệt',
    },
  },
  'RB-41P-21': {
    promptVi: 'Từ tuổi 25 đến sau 40, bạn để lại dấu ấn nghề nghiệp lớn nhất trong lĩnh vực nào?',
    labels: {
      S41_Q21_A: 'Quản lý, điều hành, hành chính, giáo dục hoặc y tế',
      S41_Q21_B: 'Kinh doanh riêng, buôn bán, tài chính hoặc đầu tư tài sản',
      S41_Q21_C: 'Kỹ thuật chuyên sâu, xây dựng, sản xuất hoặc ứng dụng công nghệ',
      S41_Q21_D: 'Tư vấn, pháp luật, nghiên cứu, văn hóa hoặc sáng tạo',
      S41_Q21_NA: 'Từng làm nhiều ngành, không gắn với riêng ngành nào',
    },
  },
  'RB-41P-22': {
    promptVi: 'Trong hơn 20 năm qua, việc kiếm và giữ tiền của bạn diễn ra thế nào?',
    labels: {
      S41_Q22_A: 'Tích lũy đều, giữ tiền kỹ và ít khi thiếu hụt đột ngột',
      S41_Q22_B: 'Thu nhiều từ chuyên môn, kinh doanh lâu năm hoặc tích lũy nhà đất',
      S41_Q22_C: 'Có lúc kiếm tiền rất nhanh, cũng từng hao hụt lớn',
      S41_Q22_D: 'Thường xoay vốn qua nhiều nguồn thu phụ, môi giới hoặc đầu tư',
      S41_Q22_NA: 'Thu chi đều đặn, không có gì nổi bật',
    },
  },
  'RB-41P-23': {
    promptVi: 'Qua nhiều năm, bạn thường gặp điều gì khi đi xa hay làm ăn ngoài quê hương?',
    labels: {
      S41_Q23_A: 'Càng đi xa càng được giúp đỡ, làm ăn thuận lợi ở nơi khác hoặc nước ngoài',
      S41_Q23_B: 'Sống và làm ăn ổn định ở nơi quen thuộc, ít cần đi xa',
      S41_Q23_C: 'Phải bươn chải, từng gặp cạnh tranh hoặc biến cố nơi đất khách',
      S41_Q23_NA: 'Không có trải nghiệm nào nổi bật',
    },
  },
  'RB-41P-24': {
    promptVi: 'Nhìn lại việc tích lũy nhà đất và tài sản lâu dài, bước ngoặt lớn nhất của bạn là gì?',
    labels: {
      S41_Q24_A: 'Trước tuổi 35 đã có nền tảng vững và tiếp tục mua thêm nhà đất',
      S41_Q24_B: 'Ban đầu được cha mẹ hỗ trợ tài sản, đến trung niên tích lũy thêm',
      S41_Q24_C: 'Thời trẻ vất vả, sau khoảng 38–40 tuổi mới ổn định nhà cửa và tích lũy',
      S41_Q24_D: 'Từng mất hoặc phải bán tài sản rồi gây dựng lại',
      S41_Q24_NA: 'Tài sản thay đổi đều, không có bước ngoặt rõ',
    },
  },
};

export function getQuestionCopy(question: WebRectificationQuestion): WebRectificationQuestion {
  if (!Object.hasOwn(copyById, question.id)) return question;
  const { promptVi, labels } = copyById[question.id];
  return {
    ...question,
    promptVi,
    options: question.options.map(option => Object.hasOwn(labels, option.id)
      ? { ...option, labelVi: labels[option.id] }
      : option),
  };
}
