/**
 * Category 3b: Thập Thần Cách Cục, Trích Thiên Tủy, Uyên Hải Tử Bình & Tử Bình Chân Thuyên (48 Rules)
 * Grounded in sovana/specs/classics/bazi_cung_thong_trich_thien.json
 */

const RULES = [
  {
    "id": "VM-BZ-121",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng kiến Chính Quan thấu xuất: nội lực sung mãn gánh vác trọn vẹn kỷ cương trách nhiệm, đường công danh chính thống rộng mở.",
    "actionableAdviceVi": "Tự tin ứng tuyển các vị trí lãnh đạo định chế lớn và duy trì chuẩn mực quản trị minh bạch.",
    "classicalSource": "淵海子平 · 正官論 (zh_bazi_yuan_hai_zi_ping.md:509)",
    "hanziOriginal": "又曰，于月令得之是也，喜身旺、印綬。",
    "hanViet": "Hựu viết, ư nguyệt lệnh đắc chi thị dã, hỉ thân vượng, ấn thụ.",
    "literalMeaningVi": "Chính Quan đắc lệnh nơi nguyệt lệnh rất ưa Thân Vượng và Ấn Thụ trợ lực để gánh vác quý khí.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-122",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thất Sát"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng địch nổi Thất Sát (\"Thân Sát lưỡng đình\"): bản lĩnh thép chuyển hóa áp lực khắc nghiệt thành uy quyền điều hành thực chiến.",
    "actionableAdviceVi": "Nhận trọng trách giải quyết khủng hoảng hoặc mở rộng địa bàn cạnh tranh cao để tối ưu lợi thế.",
    "classicalSource": "淵海子平 · 論偏官 (zh_bazi_yuan_hai_zi_ping.md:569)",
    "hanziOriginal": "偏官如虎怕冲多，运旺身强岂奈何；身弱虎强成祸患，身强制伏贵中和。",
    "hanViet": "Thiên Quan như hổ phạ xung đa, vận vượng thân cường khởi nại hà; thân nhược hổ cường thành họa hoạn, thân cường chế phục quý trung hòa.",
    "literalMeaningVi": "Thất Sát mạnh như mãnh hổ; khi Thân Vượng đủ sức chế phục điều hòa thì biến thành đại quý.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-123",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng gặp Chính Tài đắc căn (\"Thân cường thắng Tài\"): đủ năng lực vận hành và nắm giữ khối tài sản thực bền vững.",
    "actionableAdviceVi": "Đẩy mạnh hoạt động sản xuất kinh doanh cốt lõi và tích lũy tài sản tạo dòng tiền định kỳ.",
    "classicalSource": "子平真詮 · 論財 (zh_bazi_zi_ping_zhen_quan.md:424)",
    "hanziOriginal": "有财旺生官者，身强而不透伤官，不混七煞，贵格也。",
    "hanViet": "Hữu tài vượng sinh quan giả, thân cường nhi bất thấu Thương Quan, bất hỗn Thất Sát, quý cách dã.",
    "literalMeaningVi": "Thân cường gánh được Tài vượng sinh Quan, không tạp Thương Sát, là cách cục phú quý vững bền.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-124",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thiên Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng hội Thiên Tài: nhãn quan phân bổ vốn nhạy bén, đủ bản lĩnh nắm bắt các thương vụ đầu tư quy mô lớn.",
    "actionableAdviceVi": "Kết hợp đầu tư tăng trưởng đa ngành với nguyên tắc phân bổ danh mục khoa học.",
    "classicalSource": "淵海子平 · 論偏財 (zh_bazi_yuan_hai_zi_ping.md:480)",
    "hanziOriginal": "偏财主人慷慨、不甚吝财，惟是得地不止。",
    "hanViet": "Thiên Tài chủ nhân khảng khái, bất thậm lận tài, duy thị đắc địa bất chỉ.",
    "literalMeaningVi": "Thiên Tài chủ tính hào sảng rộng rãi, khi Thân Tài đắc địa thì nguồn tài lộc phát triển không ngừng.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-125",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thực Thần"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng có Thực Thần tiết tú: khí lực dồi dào chuyển hóa thành tài năng sáng tạo chuyên môn thanh nhã và phúc lộc tự nhiên.",
    "actionableAdviceVi": "Đầu tư xây dựng sản phẩm trí tuệ, thương hiệu chuyên gia hoặc nghệ thuật ẩm thực - văn hóa chất lượng cao.",
    "classicalSource": "子平真詮 · 論食神 (zh_bazi_zi_ping_zhen_quan.md:494)",
    "hanziOriginal": "如身强食旺而财透，大贵之格。",
    "hanViet": "Như thân cường thực vượng nhi tài thấu, đại quý chi cách.",
    "literalMeaningVi": "Thân cường lại có Thực Thần vượng tiết tú sinh Tài thấu lộ là cách cục đại quý.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-126",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thương Quan"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng phát lộ Thương Quan (\"Thương Quan thổ tú\"): tư duy đột phá vượt khuôn mẫu, sắc bén trong công nghệ mới và hùng biện.",
    "actionableAdviceVi": "Hướng sự sắc sảo vào đổi mới sáng tạo sản phẩm thay vì công kích quy trình hành chính truyền thống.",
    "classicalSource": "子平真詮 · 論傷官 (zh_bazi_zi_ping_zhen_quan.md:564)",
    "hanziOriginal": "伤官虽非吉神，实为秀气。故文人学士，多与伤官格内详之。",
    "hanViet": "Thương Quan tuy phi cát thần, thực vi tú khí. Cố văn nhân học sĩ, đa dữ Thương Quan cách nội tường chi.",
    "literalMeaningVi": "Thương Quan tuy không phải cát thần thuần túy nhưng thực chất là tú khí phát lộ tài hoa của bậc văn nhân học sĩ.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-127",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Kiếp Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng lại lộ Kiếp Tài (\"Tỷ Kiếp tranh Tài\"): nội lực dư thừa dễ sinh chủ quan lấn át đối tác hoặc hao hụt do hùn hạp chia phần.",
    "actionableAdviceVi": "Ưu tiên mô hình sở hữu cổ phần độc lập rõ ràng và trích ngân sách chủ động cho đào tạo/cộng đồng để hóa giải tranh đoạt.",
    "classicalSource": "淵海子平 · 論劫財 (zh_bazi_yuan_hai_zi_ping.md:727)",
    "hanziOriginal": "五阴见五阳为劫财，主破耗、防小人，不剋妻。",
    "hanViet": "Ngũ âm kiến ngũ dương vi Kiếp Tài, chủ phá hao, phòng tiểu nhân, bất khắc thê.",
    "literalMeaningVi": "Kiếp Tài dễ gây phá hao tài sản và tranh đoạt lợi ích, cần đề phòng tiểu nhân và minh bạch quyền lợi.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-128",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Ấn"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Vượng thêm Chính Ấn sinh phù dày: nền tảng bằng cấp bảo hộ vững nhưng dễ sinh tâm lý ỷ lại vùng an toàn nếu thiếu Thực Tài tiết khí.",
    "actionableAdviceVi": "Chủ động dấn thân thực chiến thương trường để chuyển hóa kho lý thuyết thành giá trị thương mại thực tế.",
    "classicalSource": "子平真詮 · 論印綬 (zh_bazi_zi_ping_zhen_quan.md:464)",
    "hanziOriginal": "有印而用伤食者，身强印旺，恐其太过，泄身以为秀气。",
    "hanViet": "Hữu Ấn nhi dụng Thương Thực giả, thân cường Ấn vượng, khủng kỳ thái quá, tiết thân dĩ vi tú khí.",
    "literalMeaningVi": "Thân đã mạnh mà Ấn lại vượng sợ thái quá trì trệ, cần Thực Thương tiết khí để phát lộ tú khí.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-129",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Ấn"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược đắc Chính Ấn hộ thân: tri thức học thuật, bằng cấp chuẩn mực và quý nhân trưởng bối là nguồn sinh lực nâng đỡ cốt tử.",
    "actionableAdviceVi": "Không ngừng học tập nâng chuẩn chuyên môn và làm việc trong các tổ chức có hệ thống bảo trợ bài bản.",
    "classicalSource": "淵海子平 · 論正財 (zh_bazi_yuan_hai_zi_ping.md:444)",
    "hanziOriginal": "喜印綬者，能生身主弱故也。",
    "hanViet": "Hỉ Ấn Thụ giả, năng sinh thân chủ nhược cố dã.",
    "literalMeaningVi": "Mệnh Thân Nhược rất ưa Ấn Thụ vì Ấn có công năng sinh phù, bồi đắp nguyên khí cho Nhật Chủ.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-130",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thiên Ấn"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược gặp Thiên Ấn trợ lực: trực giác chuyên sâu ở lĩnh vực ngách (công nghệ đặc thù, y học, nghiên cứu dữ liệu) bù đắp hoàn hảo cho thể lực.",
    "actionableAdviceVi": "Trở thành chuyên gia sở hữu bí quyết kỹ thuật ngách khó thay thế thay vì cạnh tranh bằng quy mô vốn.",
    "classicalSource": "子平真詮 · 論印綬 (zh_bazi_zi_ping_zhen_quan.md:460)",
    "hanziOriginal": "印缓喜忌生财，正偏同为美格，故财与印，不分偏正，同为一格而论之。",
    "hanViet": "Ấn thụ hỉ kỵ sinh tài, chính thiên đồng vi mỹ cách, cố Tài dữ Ấn, bất phân thiên chính, đồng vi nhất cách nhi luận chi.",
    "literalMeaningVi": "Chính Ấn và Thiên Ấn khi sinh phù đúng lúc cho Nhật Chủ đều thành mỹ cách hộ thân đắc lực.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-131",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Tỷ Kiên"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược đắc Tỷ Kiên đồng hành (\"Đắc bằng trợ lực\"): hợp tác cùng anh em, đồng nghiệp cùng chí hướng giúp nhân đôi sức chịu tải.",
    "actionableAdviceVi": "Chọn mô hình đồng sáng lập (co-founder) hoặc liên danh chuyên gia để chia sẻ áp lực vận hành.",
    "classicalSource": "子平真詮 · 論建祿月劫取運 (zh_bazi_zi_ping_zhen_quan.md:648)",
    "hanziOriginal": "禄劫用财而带伤食，财食重则喜印缓，而不忌比肩。",
    "hanViet": "Lộc Kiếp dụng Tài nhi đới Thương Thực, Tài Thực trọng tắc hỉ Ấn thụ, nhi bất kỵ Tỷ Kiên.",
    "literalMeaningVi": "Khi Tài Thực nặng làm Thân Nhược, mệnh rất cần Ấn thụ và chẳng ngại Tỷ Kiên đồng hành trợ lực.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-132",
    "silo": "bazi",
    "stratum": 1,
    "domain": "thien_di",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Kiếp Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược có Kiếp Tài trợ lực ngoài xã hội: mạng lưới cộng đồng và đối tác liên kết giúp vượt qua những bài toán vượt sức một người.",
    "actionableAdviceVi": "Tham gia sâu vào hiệp hội nghề nghiệp và thiết lập cơ chế chia sẻ lợi ích win-win minh bạch.",
    "classicalSource": "滴天髓闡微 · 辟謬 (zh_bazi_di_tian_sui_chan_wei.md:243)",
    "hanziOriginal": "命中至理，只存用神，不拘财、官、印绶、比劫、食伤、枭杀，皆可为用，勿以名之美者为佳，恶者为憎。",
    "hanViet": "Mệnh trung chí lý, chỉ tồn dụng thần, bất câu Tài, Quan, Ấn thụ, Tỷ Kiếp, Thực Thương, Kiêu Sát, giai khả vi dụng, vật dĩ danh chi mỹ giả vi giai, ác giả vi tăng.",
    "literalMeaningVi": "Chí lý mệnh học cốt ở dụng thần; khi Thân Nhược thì Tỷ Kiếp cũng trở thành trợ lực quý, chớ câu nệ tên gọi cát hung.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-133",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tat_ach",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thất Sát"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược gặp Thất Sát công thân: áp lực trách nhiệm và cạnh tranh ngoại cảnh vượt ngưỡng chịu đựng cơ địa nếu thiếu Ấn tinh hóa giải.",
    "actionableAdviceVi": "Học cách từ chối các cam kết quá tải, ưu tiên bảo dưỡng sức khỏe nền và dùng quy trình pháp lý che chắn.",
    "classicalSource": "子平真詮 · 論偏官 (zh_bazi_zi_ping_zhen_quan.md:538)",
    "hanziOriginal": "亦有煞重身轻，用食则身不能当，不若专而朝印。",
    "hanViet": "Diệc hữu Sát trọng thân khinh, dụng Thực tắc thân bất năng đương, bất nhược chuyên nhi triều Ấn.",
    "literalMeaningVi": "Khi Thất Sát nặng mà Thân nhẹ, sức bản thân khó kham nổi nên cần chuyên tâm lấy Ấn tinh để hóa Sát sinh Thân.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-134",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược gặp Tài tinh vượng (\"Phú ốc bần nhân — Tài đa thân nhược\"): cơ hội thị trường hiển hiện nhiều nhưng tự gồng gánh dễ kiệt sức hoặc hụt vốn.",
    "actionableAdviceVi": "Tuyệt đối tránh vay nợ đòn bẩy cao; hãy cổ phần hóa hoặc thuê đội ngũ vận hành để mượn lực gánh tài.",
    "classicalSource": "淵海子平 · 論正財 (zh_bazi_yuan_hai_zi_ping.md:422)",
    "hanziOriginal": "如吾身方且自萎懦而不振，虽妻财丰厚，但能目视，终不可一毫受用。",
    "hanViet": "Như ngô thân phương thả tự ủy nọa nhi bất chấn, tuy thê tài phong hậu, đản năng mục thị, chung bất khả nhất hào thụ dụng.",
    "literalMeaningVi": "Nếu Thân tự yếu nhược không đủ lực gánh thì dù tài lộc trước mắt dồi dào cũng chỉ trông thấy mà khó hưởng trọn vẹn.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-135",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thiên Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược lộ Thiên Tài: dễ bị hấp dẫn bởi các dự án đầu tư quy mô vượt tầm kiểm soát thanh khoản cá nhân.",
    "actionableAdviceVi": "Giới hạn tỷ trọng đầu tư mạo hiểm dưới 15% tổng tài sản ròng và ưu tiên bồi đắp kỹ năng tạo thu nhập chủ động.",
    "classicalSource": "淵海子平 · 論偏財 (zh_bazi_yuan_hai_zi_ping.md:478)",
    "hanziOriginal": "财盛无所往而不妙，且恐身势无力耳。",
    "hanViet": "Tài thịnh vô sở vãng nhi bất diệu, thả khủng thân thế vô lực nhĩ.",
    "literalMeaningVi": "Thiên Tài tuy vượng đẹp nhưng điều đáng ngại nhất là thế Thân không đủ lực để khống chế và giữ vững.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-136",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tat_ach",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "THAN_NHUOC"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thương Quan"
        }
      ]
    },
    "claimVi": "Bát Tự Thân Nhược lại gặp Thương Quan tiết khí mạnh: tâm huyết dốc cạn cho sáng tạo và công việc dễ gây suy nhược khí huyết, mất ngủ.",
    "actionableAdviceVi": "Áp dụng nhịp làm việc có chu kỳ nghỉ phục hồi bắt buộc và bồi bổ dinh dưỡng ấm bổ tỳ thận.",
    "classicalSource": "子平真詮 · 論傷官 (zh_bazi_zi_ping_zhen_quan.md:578)",
    "hanziOriginal": "有伤官用煞印者，伤多身弱，赖煞生印以帮身而制伤。",
    "hanViet": "Hữu Thương Quan dụng Sát Ấn giả, Thương đa thân nhược, lại Sát sinh Ấn dĩ bang thân nhi chế Thương.",
    "literalMeaningVi": "Khi Thương Quan nhiều làm Thân Nhược hao tiết, cần dựa vào Ấn tinh để nâng đỡ bản thân và tiết chế Thương Quan.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-137",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "CAN_BANG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        }
      ]
    },
    "claimVi": "Bát Tự Cân Bằng Trung Hòa hội Chính Quan: khí mạch ngũ hành lưu thông êm ả, sự nghiệp thăng tiến bền vững ít biến động cực đoan.",
    "actionableAdviceVi": "Duy trì nhịp độ phát triển đều đặn, lấy sự ổn định và uy tín dài hạn làm lợi thế cạnh tranh.",
    "classicalSource": "淵海子平 · 正官論 (zh_bazi_yuan_hai_zi_ping.md:505)",
    "hanziOriginal": "盖人之命，宜得中和之气，太过与不及同；中和之气为福厚，偏党之剋为灾殃。",
    "hanViet": "Cái nhân chi mệnh, nghi đắc trung hòa chi khí, thái quá dữ bất cập đồng; trung hòa chi khí vi phúc hậu, thiên đảng chi khắc vi tai ương.",
    "literalMeaningVi": "Mệnh người quý nhất ở khí trung hòa không thái quá cũng không bất cập; Chính Quan hội trung hòa tất phúc hậu bền lâu.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-138",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "CAN_BANG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Tài"
        }
      ]
    },
    "claimVi": "Bát Tự Cân Bằng gặp Chính Tài điều hòa: thu chi chừng mực, năng lực kiếm tiền và khả năng giữ tiền cân xứng hài hòa.",
    "actionableAdviceVi": "Thực hiện chiến lược tích sản đa lớp đều đặn theo từng cột mốc đại vận mười năm.",
    "classicalSource": "滴天髓闡微 · 官殺 (zh_bazi_di_tian_sui_chan_wei.md:2103)",
    "hanziOriginal": "官星独发而清，癸水润土养金，生化不悖，财旺生官，中和纯粹。",
    "hanViet": "Quan tinh độc phát nhi thanh, Quý Thủy nhuận Thổ dưỡng Kim, sinh hóa bất bội, tài vượng sinh quan, trung hòa thuần túy.",
    "literalMeaningVi": "Khí mạch sinh hóa không trái nghịch, Tài tinh vượng mà trung hòa thuần túy thì tài lộc và địa vị cùng vững bền.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-139",
    "silo": "bazi",
    "stratum": 1,
    "domain": "phuc",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "CAN_BANG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thực Thần"
        }
      ]
    },
    "claimVi": "Bát Tự Cân Bằng hội Thực Thần: đời sống tinh thần và vật chất dung thông, biết thưởng thức giá trị văn hóa mà không sa đà phung phí.",
    "actionableAdviceVi": "Phát triển các dự án tri thức hoặc dịch vụ chăm sóc sức khỏe - giáo dục bền vững.",
    "classicalSource": "淵海子平 · 論食神 (zh_bazi_yuan_hai_zi_ping.md:395)",
    "hanziOriginal": "命中带此者，主人财厚食丰、腹量宽洪、肌体肥大、优游自足、有子息、有寿考。",
    "hanViet": "Mệnh trung đới thử giả, chủ nhân tài hậu thực phong, phúc lượng khoan hồng, cơ thể phì đại, ưu du tự túc, hữu tử tức, hữu thọ khảo.",
    "literalMeaningVi": "Thực Thần điều hòa trong mệnh chủ tài thực dồi dào, lòng dạ khoan hòa, cuộc sống ung dung tự tại và phúc thọ.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-140",
    "silo": "bazi",
    "stratum": 1,
    "domain": "phu_the",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_strength_is",
          "value": "CAN_BANG"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Ấn"
        }
      ]
    },
    "claimVi": "Bát Tự Cân Bằng đắc Chính Ấn ôn hòa: gia đạo êm ấm, cách ứng xử điềm đạm thấu tình đạt lý tạo nền tảng hôn nhân bền chặt.",
    "actionableAdviceVi": "Tiếp tục vun đắp văn hóa đối thoại tôn trọng và hiếu học trong gia đình.",
    "classicalSource": "滴天髓闡微 · 天道 (zh_bazi_di_tian_sui_chan_wei.md:87)",
    "hanziOriginal": "日主印绶不伤，精神旺足，纯粹中和。",
    "hanViet": "Nhật chủ Ấn thụ bất thương, tinh thần vượng túc, thuần túy trung hòa.",
    "literalMeaningVi": "Nhật Chủ và Ấn Thụ không bị tổn thương, tinh thần sung mãn, khí tượng thuần túy trung hòa thì gia đạo và sự nghiệp đều an hòa.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-141",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "day_stem_in",
      "stems": [
        2,
        9
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thông Thiên Luận] Khí chất Bính Hỏa rực rỡ, quang minh và bộc trực; khí chất Quý Thủy nhu hòa, thấm sâu, tinh tế và giàu sức thích nghi.",
    "actionableAdviceVi": "Người mang Nhật Chủ Bính cần giữ sự tiết chế để tránh nóng vội; người mang Nhật Chủ Quý nên rèn bản lĩnh kiên định trước biến động.",
    "classicalSource": "滴天髓 · 通天論 (zh_bazi_di_tian_sui.md:127)",
    "hanziOriginal": "五陽皆陽丙為最，五陰皆陰癸為至。",
    "hanViet": "Ngũ dương giai dương Bính vi tối, ngũ âm giai âm Quý vi chí.",
    "literalMeaningVi": "Trong năm Can dương thì Bính Hỏa thuần dương mạnh nhất; trong năm Can âm thì Quý Thủy thuần âm sâu nhất.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-142",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "day_stem_in",
      "stems": [
        0,
        2,
        4,
        6,
        8
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thông Thiên Luận] Can dương thiên về giữ vững nguyên tắc nội tại ngay cả khi áp lực lớn; Can âm linh hoạt xoay chuyển theo bối cảnh và dòng chảy thời cuộc.",
    "actionableAdviceVi": "Can dương cần học cách thỏa hiệp chiến lược; Can âm cần thiết lập ranh giới giá trị cốt lõi để không bị cuốn trôi.",
    "classicalSource": "滴天髓 · 通天論 (zh_bazi_di_tian_sui.md:132)",
    "hanziOriginal": "五陽從氣不從勢，五陰從勢無情義。",
    "hanViet": "Ngũ dương tòng khí bất tòng thế, ngũ âm tòng thế vô tình nghĩa.",
    "literalMeaningVi": "Năm Can dương trọng khí bản nguyên mà ít khuất phục thế ngoài; năm Can âm dễ thuận theo đại thế hoàn cảnh.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-143",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        0
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Giáp] Nhật Chủ Giáp Mộc mang chí hướng vươn cao, chính trực và có năng lực gánh vác lâu dài khi được môi trường ấm áp, cân bằng nuôi dưỡng.",
    "actionableAdviceVi": "Xây dựng nền tảng chuyên môn sâu (rễ vững), chọn môi trường khích lệ sáng tạo (Hỏa) và tránh ôm đồm quá tải.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:143)",
    "hanziOriginal": "甲木參天，脱胎要火，春不容金，秋不容土，火熾乘龍，水蕩騎虎，地潤天和，植立千古。",
    "hanViet": "Giáp Mộc tham thiên, thoát thai yếu Hỏa, xuân bất dung Kim, thu bất dung Thổ, hỏa sí thừa Long, thủy đãng kỵ Hổ, địa nhuận thiên hòa, thực lập thiên cổ.",
    "literalMeaningVi": "Giáp Mộc như đại thụ chọc trời, đầu xuân cần Hỏa sưởi, mùa xuân kỵ Kim quá nặng, mùa thu cần Thủy trước Thổ; Hỏa quá vượng cần Thìn tiết, Thủy quá lớn cần Dần nạp.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-144",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        1
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Ất] Nhật Chủ Ất Mộc khéo léo, dẻo dai và có sức sống bền bỉ trong nghịch cảnh nhờ khả năng liên kết đồng đội và nương tựa hệ sinh thái vững.",
    "actionableAdviceVi": "Phát huy thế mạnh kết nối, tìm người đồng hành hoặc cố vấn tin cậy (Đằng la hệ Giáp) và tránh làm việc trong môi trường ẩm trệ thiếu động lực.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:149)",
    "hanziOriginal": "乙木雖柔，刲羊解牛，懷丁抱丙，跨雞乘猴，虛濕之地，騎馬亦憂，籐蘿繫甲，可春可秋。",
    "hanViet": "Ất Mộc tuy nhu, khuê Dương giải Ngưu, hoài Đinh bão Bính, khóa Kê thừa Hầu, hư thấp chi địa, kỵ Mã diệc ưu, đằng la hệ Giáp, khả xuân khả thu.",
    "literalMeaningVi": "Ất Mộc tuy mềm mại như dây leo nhưng đủ sức chế hóa Thổ Sửu Mùi; có Bính Đinh ấm áp thì không ngại Kim Dậu Thân; tựa vào Giáp Mộc đại thụ thì bốn mùa đều vững.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-145",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        2
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Bính] Nhật Chủ Bính Hỏa giàu năng lượng dẫn dắt, hào sảng và tỏa sáng tự nhiên; khi tiết chế được sự cực đoan sẽ trở thành điểm tựa ấm áp cho tập thể.",
    "actionableAdviceVi": "Giữ kỷ luật nghỉ ngơi và lắng nghe phản hồi, đặc biệt khi vận thế thuận lợi dễ hưng phấn quá mức.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:154)",
    "hanziOriginal": "丙火猛烈，欺霜侮雪，能煆庚金，逄辛反怯，土眾成慈，水猖顯節，虎馬犬鄉，甲來焚滅。",
    "hanViet": "Bính Hỏa mãnh liệt, khi sương vũ tuyết, năng đoán Canh Kim, phùng Tân phản khiếp, Thổ chúng thành từ, Thủy xương hiển tiết, Hổ Mã Khuyển hương, Giáp lai phần diệt.",
    "literalMeaningVi": "Bính Hỏa mạnh mẽ chẳng ngại băng sương, rèn được Canh Kim nhưng gặp Tân lại hợp hóa thành dịu; gặp Thổ nhiều thành bao dung, gặp Thủy vượng giữ tiết tháo, nhưng tam hợp Dần Ngọ Tuất lại thêm Giáp Mộc dễ bùng cháy quá độ.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-146",
    "silo": "bazi",
    "stratum": 1,
    "domain": "phuc",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        3
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Đinh] Nhật Chủ Đinh Hỏa tinh tế, sâu sắc như ngọn đèn trí tuệ, càng trong giai đoạn thử thách càng giữ được sự minh mẫn và lòng trung thành.",
    "actionableAdviceVi": "Kiên trì trau dồi tri thức nền tảng (Ấn Mộc) để duy trì nguồn sáng nội tâm ổn định suốt đường dài.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:159)",
    "hanziOriginal": "丁火柔中，內性昭融，抱乙而考，合壬而忠，旺而不烈，衰而不窮，如有嫡母，可秋可冬。",
    "hanViet": "Đinh Hỏa nhu trung, nội tính chiêu dung, bão Ất nhi hiếu, hợp Nhâm nhi trung, vượng nhi bất liệt, suy nhi bất cùng, như hữu đích mẫu, khả thu khả đông.",
    "literalMeaningVi": "Đinh Hỏa mềm mại trung hòa mà bên trong sáng suốt; vượng không gay gắt, suy không tắt lịm; có Giáp Mộc (đích mẫu) tiếp sức thì thu đông vẫn bền bỉ.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-147",
    "silo": "bazi",
    "stratum": 1,
    "domain": "dien",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        4
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Mậu] Nhật Chủ Mậu Thổ đáng tin cậy, vững vàng và có khả năng giữ nhịp cho cả tổ chức nhờ tính nhất quán và sức chịu đựng cao.",
    "actionableAdviceVi": "Giữ tư duy cởi mở để tránh cố chấp, chủ động tiếp nhận dòng chảy mới (Thủy/Mộc) giúp hệ thống không bị khô cứng.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:164)",
    "hanziOriginal": "戊土固重，既中且正，靜翕動闢，萬物司命，水旺物生，火燥囍潤，若在坤艮，怕沖宜靜。",
    "hanViet": "Mậu Thổ cố trọng, ký trung thả chính, tĩnh hấp động tích, vạn vật tư mệnh, Thủy vượng vật sinh, Hỏa táo hỉ nhuận, nhược tại Khôn Cấn, phạ xung nghi tĩnh.",
    "literalMeaningVi": "Mậu Thổ như núi cao vững chãi, trung chính hậu trọng; gặp Thủy vượng giúp sinh trưởng, Hỏa khô cần nhuần ướt; đóng ở Dần Thân thích tĩnh lặng tránh xung động.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-148",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        5
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Kỷ] Nhật Chủ Kỷ Thổ khiêm nhường, bao dung và giỏi nuôi dưỡng tài năng xung quanh; sức mạnh nằm ở sự bền bỉ tích lũy âm thầm.",
    "actionableAdviceVi": "Chủ động khẳng định đóng góp của bản thân và duy trì ngọn lửa nhiệt huyết để tránh tự ti hoặc quá ôm việc cho người khác.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:169)",
    "hanziOriginal": "己土卑濕，中正蓄藏，不愁木盛，不畏水旺，火少火晦，金多金明，若要物昌，宜助宜幫。",
    "hanViet": "Kỷ Thổ ty thấp, trung chính súc tàng, bất sầu Mộc thịnh, bất úy Thủy vượng, Hỏa thiểu Hỏa hối, Kim đa Kim minh, nhược yếu vật xương, nghi trợ nghi bang.",
    "literalMeaningVi": "Kỷ Thổ như đất ruộng màu mỡ hàm chứa vạn vật, không ngại Mộc thịnh hay Thủy vượng, có khả năng dưỡng Kim sáng ngời nhưng cần Hỏa ấm và trợ lực để sinh trưởng.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-149",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        6
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Canh] Nhật Chủ Canh Kim thẳng thắn, trọng nghĩa khí và có sức bứt phá trong môi trường cạnh tranh, càng qua tôi luyện càng sắc sảo.",
    "actionableAdviceVi": "Kết hợp kỷ luật thép với sự mềm mỏng giao tiếp (Thủy thanh) để tránh gây tổn thương trong hợp tác.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:174)",
    "hanziOriginal": "庚金帶煞，剛強為最，得水而清，得火而銳，土潤則生，土乾則脆，能勝甲兄，輸於乙妹。",
    "hanViet": "Canh Kim đới sát, cương cường vi tối, đắc Thủy nhi thanh, đắc Hỏa nhi nhuệ, Thổ nhuận tắc sinh, Thổ can tắc thúy, năng thắng Giáp huynh, thâu ư Ất muội.",
    "literalMeaningVi": "Canh Kim cương nghị nhất trong mười Can, gặp Thủy thì thanh thoát, gặp Hỏa rèn thì sắc bén; Thổ ẩm sinh Kim, Thổ khô làm giòn gãy; thắng được Giáp cứng nhưng dễ mềm lòng hợp Ất.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-150",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        7
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Tân] Nhật Chủ Tân Kim có gu thẩm mỹ tinh tế, tiêu chuẩn cao và trọng danh dự; tỏa sáng mạnh mẽ khi được rèn giũa đúng phương pháp.",
    "actionableAdviceVi": "Tránh để cầu toàn thái quá gây áp lực nội tâm; tìm không gian thể hiện giá trị tinh gọn và giữ vòng kết nối ấm áp.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:179)",
    "hanziOriginal": "辛金軟弱，溫潤而清，畏土之疊，樂水之盈，能扶社稷，能救生靈，熱則喜母，寒則喜丁。",
    "hanViet": "Tân Kim nhuyễn nhược, ôn nhuận nhi thanh, úy Thổ chi điệp, lạc Thủy chi doanh, năng phù xã tắc, năng cứu sinh linh, nhiệt tắc hỉ mẫu, hàn tắc hỉ Đinh.",
    "literalMeaningVi": "Tân Kim ôn nhuận thanh tú như châu ngọc, sợ Thổ dày vùi lấp, ưa Thủy gột rửa sáng ngời; mùa hạ nóng cần Thổ ẩm che chở, mùa đông lạnh cần Đinh Hỏa sưởi ấm.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-151",
    "silo": "bazi",
    "stratum": 1,
    "domain": "thien_di",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        8
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Nhâm] Nhật Chủ Nhâm Thủy có tầm nhìn rộng, thông tuệ và khả năng điều phối nguồn lực lớn khi có mục tiêu rõ ràng làm bờ đê định hướng.",
    "actionableAdviceVi": "Thiết lập kế hoạch hành động cụ thể và cam kết dài hạn để dòng năng lượng sáng tạo không bị phân tán.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:184)",
    "hanziOriginal": "壬水汪洋，能洩金氣，剛中之德，周流不滯，通根透癸，沖天奔地，化則有情，從則相濟。",
    "hanViet": "Nhâm Thủy uông dương, năng tiết Kim khí, cương trung chi đức, chu lưu bất trệ, thông căn thấu Quý, xung thiên bôn địa, hóa tắc hữu tình, tòng tắc tương tế.",
    "literalMeaningVi": "Nhâm Thủy mênh mông như đại dương sông lớn, lưu thông không ngừng; nếu có rễ mạnh và Quý trợ sẽ cuồn cuộn khó ngăn, biết điều tiết bằng Thổ Mộc thì sinh ích lớn.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-152",
    "silo": "bazi",
    "stratum": 1,
    "domain": "phuc",
    "polarity": "CAT",
    "when": {
      "op": "day_stem_in",
      "stems": [
        9
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Thiên Can Luận — Quý] Nhật Chủ Quý Thủy nhạy bén, giàu trực giác và khả năng thấu cảm sâu sắc; lấy nhu thắng cương là sở trường tự nhiên.",
    "actionableAdviceVi": "Tin vào trực giác phân tích nhưng cần neo giữ bằng dữ kiện thực tế và duy trì ranh giới năng lượng cá nhân.",
    "classicalSource": "滴天髓 · 天干論 (zh_bazi_di_tian_sui.md:189)",
    "hanziOriginal": "癸水至弱，達於天津，龍德而運，功化斯神，不畏火土，不論庚辛，合戊見火，火根乃真。",
    "hanViet": "Quý Thủy chí nhược, đạt ư Thiên Tân, long đức nhi vận, công hóa tư thần, bất úy Hỏa Thổ, bất luận Canh Tân, hợp Mậu kiến Hỏa, Hỏa căn nãi chân.",
    "literalMeaningVi": "Quý Thủy như mưa móc tinh khiết, tuy nhu nhược mà thấu suốt trời cao; khéo vận dụng Mộc Thủy sẽ hóa giải Hỏa Thổ, âm thầm nuôi dưỡng vạn vật.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-153",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thất Sát"
        }
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Cách Cục Luận] Vừa có Chính Quan (khuôn phép) vừa có Thất Sát (quyết liệt) dễ tạo áp lực đa chiều nếu thiếu điều phối; khi chọn được một trục ưu tiên rõ ràng sẽ thành khí phách lãnh đạo.",
    "actionableAdviceVi": "Thống nhất kỷ luật công việc và mục tiêu hành động theo một hướng chính, tránh ôm đồm hai vai trò trái ngược cùng lúc.",
    "classicalSource": "滴天髓 · 格局論 (zh_bazi_di_tian_sui.md:332)",
    "hanziOriginal": "官煞相混來問我，有可有不可。",
    "hanViet": "Quan Sát tương hỗn lai vấn ngã, hữu khả hữu bất khả.",
    "literalMeaningVi": "Chính Quan và Thất Sát cùng hiện có lúc chấp nhận được, có lúc kỵ — cốt lõi xem thần nào nắm lệnh chủ đạo và có thanh lọc quy về một mối hay không.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-154",
    "silo": "bazi",
    "stratum": 1,
    "domain": "quan",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thương Quan"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        }
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Cách Cục Luận] Cá tính sáng tạo phản biện (Thương Quan) đối diện quy chuẩn tổ chức (Chính Quan) có thể thành đột phá giá trị nếu có cầu nối lợi ích thực tế (Tài) hoặc tri thức chuẩn mực (Ấn).",
    "actionableAdviceVi": "Chuyển hóa tinh thần phản biện thành giải pháp thực tiễn (Tài) hoặc luận cứ chuyên môn vững (Ấn) thay vì đối đầu cảm tính.",
    "classicalSource": "滴天髓 · 格局論 (zh_bazi_di_tian_sui.md:337)",
    "hanziOriginal": "傷官見官果難辨，可見不可見。",
    "hanViet": "Thương Quan kiến Quan quả nan biện, khả kiến bất khả kiến.",
    "literalMeaningVi": "Thương Quan gặp Chính Quan vốn khó luận cứng: có Tài thông quan hoặc Ấn hộ thân thì thấy Quan vẫn tốt, thiếu điều tiết mới sinh xung đột.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-155",
    "silo": "bazi",
    "stratum": 1,
    "domain": "tat_ach",
    "polarity": "TRUNG",
    "when": {
      "op": "bazi_strength_is",
      "value": "THAN_NHUOC"
    },
    "claimVi": "[Trích Thiên Tủy · Tòng Hóa Luận] Khi thế lực bản thân mỏng mà xu thế môi trường quá mạnh, khôn ngoan là biết nương theo dòng chảy lớn và cộng tác cùng đội ngũ mạnh để vươn lên.",
    "actionableAdviceVi": "Định vị vai trò chuyên gia hoặc cộng sự chiến lược trong hệ sinh thái lớn thay vì đơn độc đối đầu xu thế.",
    "classicalSource": "滴天髓 · 從化論 (zh_bazi_di_tian_sui.md:348,362)",
    "hanziOriginal": "從得真者只論從，從神又有吉和凶。真從之像有幾人，假從亦可發其身。",
    "hanViet": "Tòng đắc chân giả chỉ luận Tòng, Tòng thần hựu hữu cát hòa hung. Chân Tòng chi tượng hữu kỷ nhân, giả Tòng diệc khả phát kỳ thân.",
    "literalMeaningVi": "Tòng chân thật thì thuận theo thế thần chủ đạo; người Chân Tòng rất hiếm, đa phần là Giả Tòng nhưng gặp vận trợ lực vẫn thành tựu.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-156",
    "silo": "bazi",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "bazi_strength_is",
      "value": "CAN_BANG"
    },
    "claimVi": "[Trích Thiên Tủy · Trung Hòa Luận] Trạng thái cân bằng nội tại và hài hòa với môi trường là nền tảng bền vững nhất cho sức khỏe tinh thần và sự nghiệp đường dài.",
    "actionableAdviceVi": "Duy trì nhịp sống điều độ, không thái quá trong tham vọng cũng không thụ động buông xuôi.",
    "classicalSource": "滴天髓 · 中和論 (zh_bazi_di_tian_sui.md:450)",
    "hanziOriginal": "能識中和之正理，而於五行之妙，有全能焉。",
    "hanViet": "Năng thức trung hòa chi chính lý, nhi ư Ngũ Hành chi diệu, hữu toàn năng yên.",
    "literalMeaningVi": "Thấu suốt lẽ chính của Trung Hòa là nắm trọn tinh hoa điều phối Ngũ Hành.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-157",
    "silo": "bazi",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "bazi_strength_is",
      "value": "THAN_VUONG"
    },
    "claimVi": "[Tử Bình Chân Thuyên · Nguyên Tắc Phù Ức — Thân Vượng] Nội lực dồi dào (Thân Vượng) thích hợp nhận trọng trách, sáng tạo sản phẩm hoặc quản trị mục tiêu có độ thử thách cao để năng lượng được chuyển hóa hữu ích.",
    "actionableAdviceVi": "Chủ động đặt mục tiêu lớn và đầu ra cụ thể (Thực Thương/Tài Quan) tránh để sức lực dư thừa dẫn đến bảo thủ.",
    "classicalSource": "子平真詮 (Tử Bình Chân Thuyên) — Phù Ức Thân Vượng",
    "hanziOriginal": "日主旺相，宜洩宜剋，喜食傷財官。",
    "hanViet": "Nhật Chủ vượng tướng, nghi tiết nghi khắc, hỉ Thực Thương Tài Quan.",
    "literalMeaningVi": "Nhật Chủ vượng mạnh nên dùng Thực Thương để tiết tú tài hoa hoặc dùng Tài Quan để rèn luyện, tạo giá trị thực tế.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-158",
    "silo": "bazi",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "bazi_strength_is",
      "value": "THAN_NHUOC"
    },
    "claimVi": "[Tử Bình Chân Thuyên · Nguyên Tắc Phù Ức — Thân Nhược] Khi nội lực mỏng (Thân Nhược), chìa khóa thành công là học hỏi chuyên sâu (Ấn) và xây dựng đội ngũ tin cậy (Tỷ Kiếp) trước khi gánh áp lực lớn.",
    "actionableAdviceVi": "Ưu tiên bồi dưỡng sức khỏe, tri thức và mạng lưới cộng sự thay vì đơn độc ôm hết trách nhiệm.",
    "classicalSource": "子平真詮 (Tử Bình Chân Thuyên) — Phù Ức Thân Nhược",
    "hanziOriginal": "日主衰弱，喜印綬生扶、比劫助身。",
    "hanViet": "Nhật Chủ suy nhược, hỉ Ấn thụ sinh phù, Tỷ Kiếp trợ thân.",
    "literalMeaningVi": "Nhật Chủ suy nhược ưa Ấn tinh nuôi dưỡng và Tỷ Kiếp đồng hành để gánh vác được Tài Quan.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-159",
    "silo": "bazi",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Ấn"
        }
      ]
    },
    "claimVi": "[Tử Bình Chân Thuyên · Luận Chính Quan & Quan Ấn Tương Sinh] Sự kết hợp giữa trách nhiệm tổ chức (Quan) và tri thức, đạo đức nghề nghiệp (Ấn) giúp xây dựng uy tín vững chắc, được cấp trên và đồng nghiệp tin trọng.",
    "actionableAdviceVi": "Gắn kết kỷ luật thực thi với việc nâng cao học thuật và giữ chuẩn mực ứng xử minh bạch.",
    "classicalSource": "子平真詮 (Tử Bình Chân Thuyên) — Luận Chính Quan",
    "hanziOriginal": "官以生印，印以護身，官印相生為貴格。",
    "hanViet": "Quan dĩ sinh Ấn, Ấn dĩ hộ thân, Quan Ấn tương sinh vi quý cách.",
    "literalMeaningVi": "Chính Quan sinh Ấn, Ấn lại nuôi dưỡng Nhật Chủ; vòng tuần hoàn Quan – Ấn – Thân tạo nên phẩm cách thanh cao và bền vững.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-160",
    "silo": "bazi",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thực Thần"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thất Sát"
        }
      ]
    },
    "claimVi": "[Tử Bình Chân Thuyên · Luận Thất Sát & Thực Thần Chế Sát] Áp lực và thử thách gay gắt (Thất Sát) khi gặp trí tuệ bình tĩnh, sáng tạo và khéo léo (Thực Thần) sẽ tạo nên năng lực giải quyết khủng hoảng xuất sắc.",
    "actionableAdviceVi": "Đối diện việc khó bằng tư duy chuyên môn điềm tĩnh và giải pháp sáng tạo thay vì đối đầu nóng nảy.",
    "classicalSource": "子平真詮 (Tử Bình Chân Thuyên) — Luận Thất Sát",
    "hanziOriginal": "食神制殺，英雄獨壓萬人。",
    "hanViet": "Thực Thần chế Sát, anh hùng độc áp vạn nhân.",
    "literalMeaningVi": "Thất Sát mạnh được Thực Thần ôn hòa chế ngự đúng độ thì áp lực chuyển hóa thành tài năng kiệt xuất.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-161",
    "silo": "bazi",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Thương Quan"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Ấn"
        }
      ]
    },
    "claimVi": "[Tử Bình Chân Thuyên · Luận Thương Quan Phối Ấn] Tư duy đột phá giàu cá tính (Thương Quan) khi có nền tảng học thuật và kỷ luật nội tâm (Chính Ấn) dẫn đường sẽ tạo ra công trình có chiều sâu.",
    "actionableAdviceVi": "Nuôi dưỡng sự tự do sáng tạo song hành cùng thói quen đọc sâu, kiểm chứng kỹ và tôn trọng nguyên tắc.",
    "classicalSource": "子平真詮 (Tử Bình Chân Thuyên) — Luận Thương Quan",
    "hanziOriginal": "傷官配印，貴不可言。",
    "hanViet": "Thương Quan phối Ấn, quý bất khả ngôn.",
    "literalMeaningVi": "Thương Quan sắc sảo phóng khoáng được Chính Ấn thu liễm và nâng tầm thành trí tuệ lớn.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-162",
    "silo": "bazi",
    "stratum": 2,
    "domain": "phuc",
    "polarity": "TRUNG",
    "when": {
      "op": "month_branch_in",
      "branches": [
        11,
        0,
        1
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Hàn Noãn Luận (Đông Hàn)] Sinh vào ba tháng Đông khí hàn tụ lại: đường lối điều hòa cần tăng dương khí, ánh sáng và nhiệt tâm kết nối.",
    "actionableAdviceVi": "Chủ động bù đắp yếu tố thời tiết/tâm tính còn lệch trong lối sống, môi trường và lựa chọn đối tác bổ khuyết.",
    "classicalSource": "滴天髓 · 寒暖論 (zh_bazi_di_tian_sui.md:480,484)",
    "hanziOriginal": "天道有寒暖，發育萬物，人道得之，不可過也。地道有燥濕，生成品彙，人道得之，不可偏也。",
    "hanViet": "Thiên đạo hữu hàn noãn, phát dục vạn vật, nhân đạo đắc chi, bất khả quá dã. Địa đạo hữu táo thấp, sinh thành phẩm vị, nhân đạo đắc chi, bất khả thiên dã.",
    "literalMeaningVi": "Trời đất có hàn ấm, khô ẩm giúp vạn vật sinh thành; mệnh người cũng cần điều hậu để tránh quá lạnh, quá nóng, quá khô hay quá ẩm.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-163",
    "silo": "bazi",
    "stratum": 2,
    "domain": "tat_ach",
    "polarity": "TRUNG",
    "when": {
      "op": "month_branch_in",
      "branches": [
        5,
        6,
        7
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Hàn Noãn Luận (Hạ Táo)] Sinh vào ba tháng Hạ khí viêm táo vượng: cần giữ sự điềm tĩnh, nguồn Thủy tưới mát và nhịp nghỉ ngơi điều độ.",
    "actionableAdviceVi": "Chủ động bù đắp yếu tố thời tiết/tâm tính còn lệch trong lối sống, môi trường và lựa chọn đối tác bổ khuyết.",
    "classicalSource": "滴天髓 · 寒暖論 (zh_bazi_di_tian_sui.md:480,484)",
    "hanziOriginal": "天道有寒暖，發育萬物，人道得之，不可過也。地道有燥濕，生成品彙，人道得之，不可偏也。",
    "hanViet": "Thiên đạo hữu hàn noãn, phát dục vạn vật, nhân đạo đắc chi, bất khả quá dã. Địa đạo hữu táo thấp, sinh thành phẩm vị, nhân đạo đắc chi, bất khả thiên dã.",
    "literalMeaningVi": "Trời đất có hàn ấm, khô ẩm giúp vạn vật sinh thành; mệnh người cũng cần điều hậu để tránh quá lạnh, quá nóng, quá khô hay quá ẩm.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-164",
    "silo": "bazi",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Tài"
        }
      ]
    },
    "claimVi": "[Trích Thiên Tủy · Quý Tiện Phú Bần Luận] Quan tinh hữu lý hội cùng Tài khí thông môn hộ: kỷ luật danh phận và nguồn tài chính hỗ trợ lẫn nhau tạo nền phú quý bền vững.",
    "actionableAdviceVi": "Nuôi dưỡng cả ba trụ cột: chuẩn mực nghề nghiệp, dòng tiền minh bạch và sự bình tĩnh nội tâm.",
    "classicalSource": "滴天髓 · 貴賤貧富吉凶壽夭論 (zh_bazi_di_tian_sui.md:903,911,926)",
    "hanziOriginal": "何知其人貴，官星有理會…何知其人富，財氣通門戶…何知其人壽，性定元氣厚。",
    "hanViet": "Hà tri kỳ nhân quý, Quan tinh hữu lý hội... Hà tri kỳ nhân phú, Tài khí thông môn hộ... Hà tri kỳ nhân thọ, tính định nguyên khí hậu.",
    "literalMeaningVi": "Biết người quý ở chỗ Quan tinh có trật tự điều phối; biết người phú ở chỗ Tài khí lưu thông có gốc; biết người thọ ở chỗ tâm tính điềm tĩnh và nguyên khí dày dặn.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-165",
    "silo": "bazi",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "day_stem_in",
          "stems": [
            6,
            7
          ]
        },
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        }
      ]
    },
    "claimVi": "[Uyên Hải Tử Bình · Cường Kim Đắc Thủy] Nhật chủ Kim thân vượng gặp Thực Thương Thủy tiết tú sẽ mài giũa sự cứng cỏi thành trí tuệ sắc sảo và khí chất thanh cao.",
    "actionableAdviceVi": "Khi cảm thấy năng lượng dư thừa hoặc bứt rứt, hãy chuyển hóa qua sáng tạo, sản xuất hoặc rèn luyện chuyên môn thay vì kiềm nén.",
    "classicalSource": "淵海子平 · 論五行生剋 (zh_bazi_yuan_hai_zi_ping.md:103)",
    "hanziOriginal": "強金得水，方挫其鋒；強水得木，方泄其勢；強木得火，方化其頑；強火得土，方止其燄；強土得金，方制其害。",
    "hanViet": "Cường Kim đắc Thủy, phương tỏa kỳ phong; cường Thủy đắc Mộc, phương tiết kỳ thế; cường Mộc đắc Hỏa, phương hóa kỳ ngoan; cường Hỏa đắc Thổ, phương chỉ kỳ diễm; cường Thổ đắc Kim, phương chế kỳ hại.",
    "literalMeaningVi": "Kim quá cứng cần Thủy làm dịu mũi nhọn; Thủy quá mạnh cần Mộc dẫn lưu; Mộc quá rậm cần Hỏa hóa tú; Hỏa quá bốc cần Thổ thu liễm; Thổ quá dày cần Kim khai phá.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-166",
    "silo": "bazi",
    "stratum": 2,
    "domain": "dien",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "month_branch_in",
          "branches": [
            1,
            4,
            7,
            10
          ]
        },
        {
          "op": "bazi_strength_is",
          "value": "THAN_VUONG"
        }
      ]
    },
    "claimVi": "[Uyên Hải Tử Bình · Tứ Mộ Khố Thân Cường] Sinh tháng Tứ Khố (Thìn Tuất Sửu Mùi) với Nhật chủ vượng: nội khí tích tụ dày dặn, rất thuận xây dựng tài sản nền tảng và kho dự trữ dài hạn.",
    "actionableAdviceVi": "Đưa năng lực tiềm ẩn ra thực hành cụ thể ngoài đời thực để chuyển hóa tiềm năng thành thành tựu.",
    "classicalSource": "淵海子平 · 四言獨步 (zh_bazi_yuan_hai_zi_ping.md:4293)",
    "hanziOriginal": "辰戌丑未，四土之神。人元三用，透旺為真。寅申巳亥，四生之局。用物身強，遇之發福。",
    "hanViet": "Thìn Tuất Sửu Mùi, tứ Thổ chi thần. Nhân nguyên tam dụng, thấu vượng vi chân. Dần Thân Tỵ Hợi, tứ Sinh chi cục. Dụng vật thân cường, ngộ chi phát phúc.",
    "literalMeaningVi": "Bốn chi Thìn Tuất Sửu Mùi tàng ba khí, lấy thần thấu lộ và vượng làm chân; bốn chi Dần Thân Tỵ Hợi là nơi Trường Sinh của Tứ Hành, thân cường dụng đúng rất phát.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-167",
    "silo": "bazi",
    "stratum": 2,
    "domain": "tai",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "month_branch_in",
          "branches": [
            1,
            4,
            7,
            10
          ]
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Tài"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Quan"
        }
      ]
    },
    "claimVi": "[Uyên Hải Tử Bình · Tài Quan Lâm Khố] Tài và Quan gặp tháng Tứ Khố tiềm tàng nội lực lớn; cần bước chuyển vận hoặc cơ hội kích hoạt đúng thời điểm để giải phóng giá trị tích lũy.",
    "actionableAdviceVi": "Tích lũy vững chắc trước khi đón sóng thay đổi, tránh e ngại mọi xáo trộn mang tính khai mở.",
    "classicalSource": "淵海子平 · 四言獨步 (zh_bazi_yuan_hai_zi_ping.md:4297)",
    "hanziOriginal": "財官臨庫，不沖不發。",
    "hanViet": "Tài Quan lâm khố, bất xung bất phát.",
    "literalMeaningVi": "Tài tinh hoặc Quan tinh nằm trong Mộ Khố (Thìn Tuất Sửu Mùi) thường cần vận hoặc chi xung khai mở đúng mức mới phát lộ.",
    "classicalStatus": "verified"
  },
  {
    "id": "VM-BZ-168",
    "silo": "bazi",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Ấn"
        },
        {
          "op": "bazi_has_ten_god",
          "tenGod": "Chính Tài"
        }
      ]
    },
    "claimVi": "[Uyên Hải Tử Bình · Tiên Ấn Hậu Tài] Cục diện song hành Chính Ấn và Chính Tài nhấn mạnh thứ tự nền tảng: lấy tri thức, uy tín và kỷ luật làm gốc trước khi mở rộng khai thác lợi ích tài chính.",
    "actionableAdviceVi": "Đầu tư vào năng lực cốt lõi và chữ tín lâu dài trước khi chạy theo lợi nhuận ngắn hạn.",
    "classicalSource": "淵海子平 · 四言獨步 (zh_bazi_yuan_hai_zi_ping.md:4299)",
    "hanziOriginal": "先印後財，自成其福。先財後印，反成其辱。",
    "hanViet": "Tiên Ấn hậu Tài, tự thành kỳ phúc. Tiên Tài hậu Ấn, phản thành kỳ nhục.",
    "literalMeaningVi": "Có học vấn/nền tảng (Ấn) trước rồi mới cầu lợi lộc (Tài) thì bền vững; ham lợi trước mà bỏ quên nền tảng hay làm Tài phá Ấn thì dễ sinh trắc trở.",
    "classicalStatus": "verified"
  }
];

export function buildCat3bBaziClassicsRules() {
  return RULES;
}
