/**
 * Category 2b: Tử Vi Đẩu Số Toàn Thư Q.1 (Judgeable Patterns) & Thái Vi / Cốt Tủy Phú (50 Rules)
 * Grounded in sovana/specs/classics/ziwei_toan_thu_cach_cuc.json & 100,000-chart empirical_rarity_report.json
 */

const RULES = [
  {
    "id": "VM-TT-001",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Vũ Khúc",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thái Âm",
              "palace": "Mệnh",
              "relation": "prev"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thái Dương",
              "palace": "Mệnh",
              "relation": "next"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Vũ Khúc",
              "palace": "Tài Bạch"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thái Âm",
              "palace": "Tài Bạch",
              "relation": "prev"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thái Dương",
              "palace": "Tài Bạch",
              "relation": "next"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Nguyệt Giáp Tài] Tài tinh Vũ Khúc được hai sao Nhật Nguyệt trợ lực hai bên: tư duy quản trị tài chính thực tế kết hợp tầm nhìn minh bạch và tích lũy bền bỉ.",
    "actionableAdviceVi": "Phát huy kỷ luật tài chính rõ ràng, kết hợp minh bạch sổ sách (Thái Dương) với dự phòng dài hạn (Thái Âm).",
    "classicalSource": "紫微斗數全書 · 卷一 · 定富局 #2 (zh_ziwei_doushu_quanshu.md:887)",
    "hanziOriginal": "武守命，日月來夾是也，財帛宮亦然。",
    "hanViet": "Vũ thủ Mệnh, Nhật Nguyệt lai giáp thị dã, Tài Bạch cung diệc nhiên.",
    "literalMeaningVi": "Vũ Khúc thủ cung Mệnh (hoặc Tài Bạch), Thái Dương và Thái Âm giáp ở hai cung liền kề.",
    "rarityPct": 2.768,
    "frequencyBps": 277,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-002",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Thiên Mã",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Vũ Khúc",
          "palace": "Mệnh",
          "relation": "prev"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Lộc Tồn",
          "palace": "Mệnh",
          "relation": "next"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Tài Lộc Giáp Mã] Năng động dịch chuyển (Thiên Mã) được bảo trợ bởi nguồn vốn và kỷ luật tài chính (Vũ Khúc, Lộc Tồn), rất hiếm và thuận cho giao thương mở rộng.",
    "actionableAdviceVi": "Mạnh dạn mở rộng mạng lưới liên vùng hoặc giao thương đa thị trường nhưng giữ nguyên tắc kiểm soát dòng tiền.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定富局 #3 (zh_ziwei_doushu_quanshu.md:888)",
    "hanziOriginal": "馬守命，武祿來夾是也，逢生旺尤妙。",
    "hanViet": "Mã thủ Mệnh, Vũ Lộc lai giáp thị dã, phùng sinh vượng vưu diệu.",
    "literalMeaningVi": "Thiên Mã thủ cung Mệnh, có Vũ Khúc và Lộc Tồn giáp hai bên cung Mệnh.",
    "rarityPct": 0.142,
    "frequencyBps": 14,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-003",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "dien",
    "polarity": "CAT",
    "when": {
      "op": "star_co_located",
      "stars": [
        "Thái Dương",
        "Thái Âm"
      ],
      "palace": "Điền Trạch"
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Nguyệt Chiếu Bích] Điền Trạch có đủ âm dương điều hòa, biểu hiện nền tảng an cư vững chãi và khả năng tích lũy tài sản cố định bền lâu.",
    "actionableAdviceVi": "Ưu tiên tích sản dài hạn và xây dựng không gian sống hài hòa ánh sáng – yên tĩnh (khác nhánh Nam Phái lấy Nhật Nguyệt ở đối cung chiếu về).",
    "classicalSource": "紫微斗數全書 · 卷一 · 定富局 #5 (zh_ziwei_doushu_quanshu.md:890)",
    "hanziOriginal": "日月臨田宅宮是也，喜居墓庫。",
    "hanViet": "Nhật Nguyệt lâm Điền Trạch cung thị dã, hỉ cư mộ khố.",
    "literalMeaningVi": "Thái Dương và Thái Âm cùng đóng tại cung Điền Trạch (tự nhiên rơi vào cung Sửu hoặc Mùi — mộ khố).",
    "rarityPct": 1.418,
    "frequencyBps": 142,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-004",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            6
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Thái Dương",
          "palace": "Mệnh"
        },
        {
          "op": "palace_major_count",
          "palace": "Mệnh",
          "exact": 1
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Kim Xán Quang Huy] Thái Dương cực vượng tại Ngọ (Nhật Lệ Trung Thiên): khí chất quang minh, chính trực, tầm nhìn rộng và có sức lan tỏa lớn.",
    "actionableAdviceVi": "Phát huy tinh thần phụng sự minh bạch và rèn sự lắng nghe để ánh sáng dẫn dắt không trở thành áp đặt.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定富局 #6 (zh_ziwei_doushu_quanshu.md:891)",
    "hanziOriginal": "太陽單守，命在午宮是也。",
    "hanViet": "Thái Dương đơn thủ, Mệnh tại Ngọ cung thị dã.",
    "literalMeaningVi": "Thái Dương độc thủ cung Mệnh tại Ngọ (cực vượng giữa trưa, không có chính tinh khác đồng cung).",
    "rarityPct": 0.539,
    "frequencyBps": 54,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-005",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "not",
          "arg": {
            "op": "or",
            "args": [
              {
                "op": "palace_has_flag",
                "palace": "Mệnh",
                "flag": "tuanTrung"
              },
              {
                "op": "palace_has_flag",
                "palace": "Mệnh",
                "flag": "trietLo"
              }
            ]
          }
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_star_count_in",
              "palace": "Mệnh",
              "stars": [
                "Tả Phụ",
                "Hữu Bật",
                "Văn Xương",
                "Văn Khúc",
                "Thiên Khôi",
                "Thiên Việt",
                "Lộc Tồn",
                "Thiên Mã"
              ],
              "min": 1
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Lộc",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Quyền",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Khoa",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_relative_palace",
                  "star": "Thái Dương",
                  "palace": "Mệnh",
                  "relation": "prev"
                },
                {
                  "op": "star_in_relative_palace",
                  "star": "Thái Âm",
                  "palace": "Mệnh",
                  "relation": "next"
                }
              ]
            },
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_relative_palace",
                  "star": "Thái Âm",
                  "palace": "Mệnh",
                  "relation": "prev"
                },
                {
                  "op": "star_in_relative_palace",
                  "star": "Thái Dương",
                  "palace": "Mệnh",
                  "relation": "next"
                }
              ]
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Nguyệt Giáp Mệnh] Được âm dương song chiếu từ hai bên cung Mệnh cùng nội lực cát tinh tại bản cung, tạo nền tảng hậu thuẫn cân bằng cả lý trí lẫn trực giác.",
    "actionableAdviceVi": "Tận dụng thế cân bằng giữa tầm nhìn công khai và hậu thuẫn gia đình để theo đuổi mục tiêu dài hạn.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #1 (zh_ziwei_doushu_quanshu.md:896)",
    "hanziOriginal": "不坐空亡，遇逢本宮有吉星是也。",
    "hanViet": "Bất tọa Không Vong, ngộ phùng bản cung hữu cát tinh thị dã.",
    "literalMeaningVi": "Thái Dương và Thái Âm giáp hai bên cung Mệnh, Mệnh không lâm Không Vong và bản cung có ít nhất một cát tinh.",
    "rarityPct": 0.742,
    "frequencyBps": 74,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-006",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                3
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Quan Lộc",
              "branches": [
                3
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Quan Lộc"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Xuất Phù Tang] Sinh khí vươn lên mạnh mẽ như mặt trời buổi sớm (Nhật Chiếu Lôi Môn): sáng tạo, nhiệt huyết, dễ tạo uy tín trong sự nghiệp công hoặc học thuật.",
    "actionableAdviceVi": "Chủ động nhận nhiệm vụ tiên phong vào giai đoạn khởi dựng và duy trì tính minh bạch trong chuyên môn.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #2 (zh_ziwei_doushu_quanshu.md:897)",
    "hanziOriginal": "日在卯守命是也，守官祿宮亦然。",
    "hanViet": "Nhật tại Mão thủ Mệnh thị dã, thủ Quan Lộc cung diệc nhiên.",
    "literalMeaningVi": "Thái Dương đóng ở cung Mão thủ Mệnh hoặc thủ cung Quan Lộc (mặt trời mọc rạng đông).",
    "rarityPct": 1.735,
    "frequencyBps": 174,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-007",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            11
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Thái Âm",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nguyệt Lạc Hợi Cung (Nguyệt Lãng Thiên Môn)] Thái Âm miếu địa tại Hợi: trí tuệ tĩnh tại, sâu sắc, giàu cảm nhận nghệ thuật hoặc nghiên cứu, tích lũy tài sản bền bỉ.",
    "actionableAdviceVi": "Phát huy chiều sâu tư duy và khả năng quản trị hậu cần, tài chính dài hạn trong sự điềm tĩnh.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #3 (zh_ziwei_doushu_quanshu.md:898)",
    "hanziOriginal": "月在亥守命是也，又名月朗天門。",
    "hanViet": "Nguyệt tại Hợi thủ Mệnh thị dã, hựu danh Nguyệt Lãng Thiên Môn.",
    "literalMeaningVi": "Thái Âm đóng tại cung Hợi thủ Mệnh, còn gọi là Nguyệt Lãng Thiên Môn.",
    "rarityPct": 0.86,
    "frequencyBps": 86,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-008",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "dien",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Điền Trạch",
          "branches": [
            0
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Thái Âm",
          "palace": "Điền Trạch"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nguyệt Sinh Thương Hải] Phúc khí an cư và nền tảng tích lũy gia sản dồi dào, hậu vận gia đạo yên ấm.",
    "actionableAdviceVi": "Xây dựng chiến lược tích lũy tài sản cố định từ sớm và giữ nếp sống gia đình hài hòa.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #4 (zh_ziwei_doushu_quanshu.md:899)",
    "hanziOriginal": "月在子宮守田宅是也。",
    "hanViet": "Nguyệt tại Tý cung thủ Điền Trạch thị dã.",
    "literalMeaningVi": "Thái Âm đóng tại cung Tý thủ cung Điền Trạch (trăng soi biển lớn).",
    "rarityPct": 0.903,
    "frequencyBps": 90,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-009",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Tử Vi",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_tam_phuong",
                  "star": "Tả Phụ",
                  "palace": "Mệnh"
                },
                {
                  "op": "star_in_tam_phuong",
                  "star": "Hữu Bật",
                  "palace": "Mệnh"
                }
              ]
            },
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_relative_palace",
                  "star": "Tả Phụ",
                  "palace": "Mệnh",
                  "relation": "prev"
                },
                {
                  "op": "star_in_relative_palace",
                  "star": "Hữu Bật",
                  "palace": "Mệnh",
                  "relation": "next"
                }
              ]
            },
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_relative_palace",
                  "star": "Hữu Bật",
                  "palace": "Mệnh",
                  "relation": "prev"
                },
                {
                  "op": "star_in_relative_palace",
                  "star": "Tả Phụ",
                  "palace": "Mệnh",
                  "relation": "next"
                }
              ]
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Phụ Bật Củng Chủ] Đế tinh Tử Vi có Tả Hữu phò tá: năng lực điều phối tổ chức, thu hút cộng sự đắc lực và nhận được sự tin cậy của tập thể.",
    "actionableAdviceVi": "Chú trọng xây dựng đội ngũ kế cận và chia sẻ công trạng để phát huy trọn vẹn sức mạnh phò tá.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #5 (zh_ziwei_doushu_quanshu.md:900)",
    "hanziOriginal": "紫微守命，二星來拱是也，夾之亦然。",
    "hanViet": "Tử Vi thủ Mệnh, nhị tinh lai củng thị dã, giáp chi diệc nhiên.",
    "literalMeaningVi": "Tử Vi thủ Mệnh; Tả Phụ và Hữu Bật cùng hội Tam Phương Tứ Chính, hoặc giáp hai bên, hoặc đồng cung.",
    "rarityPct": 2.073,
    "frequencyBps": 207,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-010",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "star_co_located",
      "stars": [
        "Tử Vi",
        "Tả Phụ",
        "Hữu Bật"
      ],
      "palace": "Mệnh"
    },
    "claimVi": "[Toàn Thư Q.1 · Quân Thần Khánh Hội] Vua tôi tương đắc ngay tại bản cung: khí chất lãnh đạo điềm đạm đi kèm mạng lưới cộng sự trung thành, rất thuận quản trị cấp cao.",
    "actionableAdviceVi": "Giữ phong thái khoan hòa, trọng dụng hiền tài và tránh độc đoán khi nắm quyền quyết định.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #6 (zh_ziwei_doushu_quanshu.md:901)",
    "hanziOriginal": "紫微左右同守命是也，更會相武陰妙上。",
    "hanViet": "Tử Vi Tả Hữu đồng thủ Mệnh thị dã, cánh hội Tướng Vũ Âm diệu thượng.",
    "literalMeaningVi": "Tử Vi, Tả Phụ và Hữu Bật đồng cung tại Mệnh (chữ 'đồng thủ' chỉ hội tụ cùng một cung).",
    "rarityPct": 0.121,
    "frequencyBps": 12,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-011",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Thiên Mã",
            "Thiên Tướng"
          ],
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "or",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Lộc Tồn",
                  "palace": "Mệnh"
                },
                {
                  "op": "sihua_in_palace",
                  "transform": "Hóa Lộc",
                  "palace": "Mệnh"
                }
              ]
            },
            {
              "op": "star_in_relative_palace",
              "star": "Lộc Tồn",
              "palace": "Mệnh",
              "relation": "next"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Hóa Lộc",
              "palace": "Mệnh",
              "relation": "next"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Lộc Mã Bội Ấn] Sự xông xáo thực thi (Thiên Mã) kết hợp uy tín giữ chữ tín (Thiên Tướng) và tài nguyên lộc khí, rất hợp vai trò đại diện, thương mại hoặc điều hành dự án lưu động.",
    "actionableAdviceVi": "Gắn tính cơ động với chuẩn mực pháp lý và chữ tín (Ấn) để phát triển bền vững.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #8 (zh_ziwei_doushu_quanshu.md:903)",
    "hanziOriginal": "馬前有祿，印星同宮是也。",
    "hanViet": "Mã tiền hữu Lộc, Ấn tinh đồng cung thị dã.",
    "literalMeaningVi": "Thiên Mã và Thiên Tướng (Ấn tinh) đồng thủ Mệnh, Lộc Tồn hoặc Hóa Lộc đồng cung hoặc ở cung kế tiếp.",
    "rarityPct": 0.314,
    "frequencyBps": 31,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-012",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Thiên Khôi",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thiên Việt",
              "palace": "Mệnh",
              "relation": "opposite"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Thiên Việt",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Thiên Khôi",
              "palace": "Mệnh",
              "relation": "opposite"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Tọa Quý Hướng Quý] Trong có cốt cách quý nhân tự trọng (tọa Quý), ngoài ra xã hội dễ gặp người nâng đỡ đồng thanh tương ứng (hướng Quý).",
    "actionableAdviceVi": "Giữ thái độ tử tế, tôn trọng tri thức và chủ động kết nối cố vấn hoặc cộng đồng chuyên môn.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #9 (zh_ziwei_doushu_quanshu.md:904)",
    "hanziOriginal": "謂魁鉞在命迭相坐拱是也。",
    "hanViet": "Vị Khôi Việt tại Mệnh điệt tương tọa củng thị dã.",
    "literalMeaningVi": "Thiên Khôi ở Mệnh và Thiên Việt ở đối cung Thiên Di (hoặc ngược lại: Việt tại Mệnh, Khôi tại Thiên Di).",
    "rarityPct": 4.606,
    "frequencyBps": 461,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-013",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Thất Sát",
          "palace": "Mệnh"
        },
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            0,
            2,
            6,
            8
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Thất Sát Triều Đẩu] Bản lĩnh quyết đoán, dám gánh vác việc lớn, có khả năng đột phá trong quản trị khủng hoảng hoặc lĩnh vực cạnh tranh cao.",
    "actionableAdviceVi": "Rèn sự điềm tĩnh và lắng nghe tập thể để uy lực quyết đoán không biến thành đơn độc.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #11 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:625,906)",
    "hanziOriginal": "見前批注〈骨髓賦〉：「七殺朝斗，爵祿榮昌。」",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú): Thất Sát triều đẩu, tước lộc vinh xương.",
    "literalMeaningVi": "Thất Sát thủ Mệnh tại bốn cung Tý, Dần, Ngọ, Thân (chỉ riêng Thất Sát tại Tý/Ngọ/Dần/Thân).",
    "rarityPct": 2.883,
    "frequencyBps": 288,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-014",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                5
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Thái Âm",
              "palace": "Quan Lộc"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                9
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Âm",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Tài Bạch"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Nguyệt Tịnh Minh] Cả hai tinh tú sáng rực cùng đắc địa trợ lực trong Tam Hợp, giúp tư duy sáng suốt và khả năng cân bằng công – tư khéo léo.",
    "actionableAdviceVi": "Khai thác thế mạnh truyền thông, quản lý hoặc tư vấn chiến lược với phong cách minh bạch.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #12 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:633,907)",
    "hanziOriginal": "見前批注（《骨髓賦》：日月並明，佐九重於堯殿）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Nhật Nguyệt tịnh minh, tá cửu trùng ư Nghiêu điện).",
    "literalMeaningVi": "Cách phổ thông: Thái Dương tại Tỵ (5), Thái Âm tại Dậu (9), Mệnh tọa Tỵ hoặc Dậu (cũng có thuyết tính Mệnh tại Sửu/Mùi tam hợp Tỵ–Dậu).",
    "rarityPct": 1.197,
    "frequencyBps": 120,
    "classicalStatus": "disputed"
  },
  {
    "id": "VM-TT-015",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            7
          ]
        },
        {
          "op": "vo_chinh_dieu",
          "palace": "Mệnh",
          "value": true
        },
        {
          "op": "star_in_relative_palace",
          "star": "Thái Dương",
          "palace": "Mệnh",
          "relation": "opposite"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Thái Âm",
          "palace": "Mệnh",
          "relation": "opposite"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Minh Châu Xuất Hải] Tuy bản cung Mệnh Vô Chính Diệu nhưng thế đứng tiếp nhận ánh sáng hội tụ từ đối cung và Tam Hợp (Cự–Cơ tại Mão, Đồng–Lương tại Hợi), học sâu hiểu rộng và tỏa sáng khi trưởng thành.",
    "actionableAdviceVi": "Tìm môi trường năng động bên ngoài (Thiên Di) để phát huy trọn vẹn ánh sáng hội tụ về Mệnh.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #13 (zh_ziwei_doushu_quanshu.md:908)",
    "hanziOriginal": "見前批注（命在未宮無正曜，對宮丑日月同度拱照）。",
    "hanViet": "Kiến tiền phê chú (Mệnh tại Mùi cung Vô Chính Diệu, đối cung Sửu Nhật Nguyệt đồng độ củng chiếu).",
    "literalMeaningVi": "Mệnh tại Mùi (7) Vô Chính Diệu (không có chính tinh), đối cung Sửu (1) có Thái Dương và Thái Âm đồng cung chiếu về.",
    "rarityPct": 0.881,
    "frequencyBps": 88,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-016",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "star_co_located",
      "stars": [
        "Thái Dương",
        "Thái Âm"
      ],
      "palace": "Mệnh"
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Nguyệt Đồng Lâm] Nội tâm dung hợp hai cực đối lập: lúc nhiệt tình cởi mở, lúc trầm tư thận trọng; khi điều hòa được nhịp nóng–lạnh sẽ tạo năng lực cân bằng hiếm có.",
    "actionableAdviceVi": "Giữ nhất quán trong cam kết với người khác để tránh thay đổi tâm trạng đột ngột.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #14 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:628,909)",
    "hanziOriginal": "見前批注（《骨髓賦》：日月同臨，官居侯伯）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Nhật Nguyệt đồng lâm, quan cư hầu bá).",
    "literalMeaningVi": "Thái Dương và Thái Âm đồng cung thủ Mệnh (tự nhiên xảy ra tại Sửu hoặc Mùi).",
    "rarityPct": 1.415,
    "frequencyBps": 142,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-017",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "TRUNG",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Thiên Hình",
            "Liêm Trinh"
          ],
          "palace": "Mệnh"
        },
        {
          "op": "star_co_located",
          "stars": [
            "Thiên Hình",
            "Liêm Trinh"
          ],
          "palace": "Thân"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Hình Tù Giáp Ấn] Tính kỷ luật nghiêm minh, cương trực và bản lĩnh hành động dứt khoát; hợp các ngành pháp chế, kiểm toán, an ninh, kỹ thuật chính xác hoặc y khoa ngoại khoa.",
    "actionableAdviceVi": "Chuyển hóa tính nguyên tắc nghiêm khắc thành kỷ luật nghề nghiệp chuẩn mực thay vì áp đặt trong đời sống tình cảm.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #15 (zh_ziwei_doushu_quanshu.md:910)",
    "hanziOriginal": "天刑廉貞同臨身命，主武勇之人。",
    "hanViet": "Thiên Hình Liêm Trinh đồng lâm Thân Mệnh, chủ vũ dũng chi nhân.",
    "literalMeaningVi": "Thiên Hình và Liêm Trinh đồng cung tại Mệnh hoặc tại Thân (chú văn gốc không yêu cầu Thiên Tướng đồng cung).",
    "rarityPct": 1.39,
    "frequencyBps": 139,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-018",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Hóa Lộc",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Hóa Quyền",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Hóa Khoa",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội)] Hội tụ đủ ba đòn bẩy: cơ hội tài lộc (Lộc), năng lực thực thi (Quyền) và uy tín tri thức (Khoa), thuận lợi đạt thành tựu được xã hội công nhận.",
    "actionableAdviceVi": "Biết đủ và giữ khiêm cung khi thuận lợi; chủ động chia sẻ giá trị để danh tiếng bền vững.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #16 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:627,911)",
    "hanziOriginal": "見前批注（《骨髓賦》：科權祿拱，名譽昭彰）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Khoa Quyền Lộc củng, danh dự chiêu chương).",
    "literalMeaningVi": "Hóa Lộc, Hóa Quyền và Hóa Khoa cùng hội tụ trong Tam Phương Tứ Chính cung Mệnh.",
    "rarityPct": 4.781,
    "frequencyBps": 478,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-019",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Tham Lang",
            "Hỏa Tinh"
          ],
          "palace": "Mệnh"
        },
        {
          "op": "star_brightness_in",
          "star": "Tham Lang",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng",
            "Đắc"
          ]
        },
        {
          "op": "star_brightness_in",
          "star": "Hỏa Tinh",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng",
            "Đắc"
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Tham Hỏa Tương Phùng] Cách cục bùng nổ mạnh mẽ hiếm gặp: khát vọng lớn gặp chất xúc tác quyết liệt tạo bước ngoặt bất ngờ về tài năng hoặc sự nghiệp.",
    "actionableAdviceVi": "Tích lũy kỹ năng bài bản trước thời điểm bứt phá để giữ thành quả lâu dài sau giai đoạn tăng tốc nhanh.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #17 (zh_ziwei_doushu_quanshu.md:912)",
    "hanziOriginal": "謂二星守命同居廟旺是也。",
    "hanViet": "Vị nhị tinh thủ Mệnh đồng cư miếu vượng thị dã.",
    "literalMeaningVi": "Tham Lang và Hỏa Tinh đồng cung thủ Mệnh và cả hai đều ở vị trí Miếu, Vượng hoặc Đắc địa (tại Sửu hoặc Tuất theo bảng độ sáng Toàn Thư).",
    "rarityPct": 0.147,
    "frequencyBps": 15,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-020",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            3
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Vũ Khúc",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Vũ Khúc Thủ Viên] Khí chất cương trực, quyết đoán tài chính tại cung Mão (cũng là thế Vũ–Sát đồng cung): nói đi đôi với làm, hợp khai phá dự án mới.",
    "actionableAdviceVi": "Chú trọng sự mềm dẻo trong giao tiếp để đối tác cảm nhận được thiện chí đằng sau sự thẳng thắn.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #18 (zh_ziwei_doushu_quanshu.md:913)",
    "hanziOriginal": "武守命卯宮是也，余不是。",
    "hanViet": "Vũ thủ Mệnh Mão cung thị dã, dư bất thị.",
    "literalMeaningVi": "Vũ Khúc thủ Mệnh tại cung Mão (3) — chú văn chỉ rõ các cung khác không kể.",
    "rarityPct": 0.713,
    "frequencyBps": 71,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-021",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            2,
            8
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Thiên Phủ",
                  "palace": "Tài Bạch"
                },
                {
                  "op": "star_in_palace",
                  "star": "Thiên Tướng",
                  "palace": "Quan Lộc"
                }
              ]
            },
            {
              "op": "and",
              "args": [
                {
                  "op": "star_in_palace",
                  "star": "Thiên Tướng",
                  "palace": "Tài Bạch"
                },
                {
                  "op": "star_in_palace",
                  "star": "Thiên Phủ",
                  "palace": "Quan Lộc"
                }
              ]
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Phủ Tướng Triều Viên] Tài Bạch và Quan Lộc giữ trọn bộ đôi Thiên Phủ – Thiên Tướng vững vàng, tạo hậu phương nguồn lực và uy tín nghề nghiệp ổn định.",
    "actionableAdviceVi": "Phát huy phong cách làm việc chuẩn mực, đáng tin cậy trong quản trị tài sản và điều hành tổ chức.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #19 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:634,914)",
    "hanziOriginal": "見前批注（《骨髓賦》：府相同來會命宮，全家食祿）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Phủ Tướng đồng lai hội Mệnh cung, toàn gia thực lộc).",
    "literalMeaningVi": "Mệnh tại Dần (2) hoặc Thân (8), Thiên Phủ và Thiên Tướng phân thủ hai cung Tài Bạch và Quan Lộc triều về Mệnh.",
    "rarityPct": 1.393,
    "frequencyBps": 139,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-022",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            2,
            8
          ]
        },
        {
          "op": "star_co_located",
          "stars": [
            "Tử Vi",
            "Thiên Phủ"
          ],
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Tử Phủ Triều Viên (Tử Phủ Đồng Cung Dần Thân)] Song đế tinh Tử Vi – Thiên Phủ đồng tọa bản cung: khí độ điềm tĩnh, khả năng bao quát chiến lược lẫn giữ nguồn lực thực tế.",
    "actionableAdviceVi": "Tránh an phận thủ thường quá sớm; đặt mục tiêu đóng góp dài hạn xứng tầm năng lực bao quát.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #20 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:625,632,915)",
    "hanziOriginal": "見前批注（《骨髓賦》：紫府同宮，終身福厚 / 紫府朝垣，食祿萬鐘）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Tử Phủ đồng cung, chung thân phúc hậu).",
    "literalMeaningVi": "Mệnh tọa tại Dần (2) hoặc Thân (8) có Tử Vi và Thiên Phủ đồng cung thủ Mệnh.",
    "rarityPct": 1.5,
    "frequencyBps": 150,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-023",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_relative_palace",
              "star": "Văn Xương",
              "palace": "Mệnh",
              "relation": "prev"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Văn Khúc",
              "palace": "Mệnh",
              "relation": "next"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_relative_palace",
              "star": "Văn Khúc",
              "palace": "Mệnh",
              "relation": "prev"
            },
            {
              "op": "star_in_relative_palace",
              "star": "Văn Xương",
              "palace": "Mệnh",
              "relation": "next"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Văn Tinh Ám Củng (Xương Khúc Giáp Mệnh)] Hai văn tinh Văn Xương và Văn Khúc kẹp hai bên cung Mệnh (hoặc chiếu hội Tam Phương): tư chất học thuật xuất sắc, văn phong thanh nhã và khả năng diễn đạt thuyết phục.",
    "actionableAdviceVi": "Phát huy thế mạnh viết lách, nghiên cứu, sư phạm hoặc truyền thông tri thức bài bản.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #21, 骨髓賦 & 文昌文曲條 (zh_ziwei_doushu_quanshu.md:641,916,1373)",
    "hanziOriginal": "見前批注（《骨髓賦》：文星暗拱，賈誼允矣登科；〈文昌文曲〉：昌曲夾命最為奇，假若命在丑宮，文昌在寅，文曲在子是也）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Văn tinh ám củng... Xương Khúc giáp Mệnh tối vi kỳ, giả nhược Mệnh tại Sửu cung, Văn Xương tại Dần, Văn Khúc tại Tý thị dã).",
    "literalMeaningVi": "Văn Xương và Văn Khúc giáp hai bên cung Mệnh (±1), hoặc củng chiếu Tam Phương.",
    "rarityPct": 2.737,
    "frequencyBps": 274,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-024",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "sihua_in_palace",
          "transform": "Hóa Quyền",
          "palace": "Mệnh"
        },
        {
          "op": "sihua_in_palace",
          "transform": "Hóa Lộc",
          "palace": "Mệnh"
        },
        {
          "op": "star_brightness_in",
          "star": "Hóa Quyền",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng",
            "Đắc",
            "Lợi",
            "Bình",
            "Bất"
          ]
        },
        {
          "op": "star_brightness_in",
          "star": "Hóa Lộc",
          "palace": "Mệnh",
          "levels": [
            "Miếu",
            "Vượng",
            "Đắc",
            "Lợi",
            "Bình",
            "Bất"
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Quyền Lộc Sinh Phùng] Khả năng tự chủ quyền lực đi liền với sinh khí tài lộc ngay tại bản mệnh, thuận cho tự kinh doanh hoặc giữ vai trò điều hành chủ chốt.",
    "actionableAdviceVi": "Giữ sự cân bằng giữa tham vọng mở rộng và trách nhiệm với đội ngũ.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #22 (zh_ziwei_doushu_quanshu.md:917)",
    "hanziOriginal": "二星守命廟旺是也，陷不是。",
    "hanViet": "Nhị tinh thủ Mệnh miếu vượng thị dã, hãm bất thị.",
    "literalMeaningVi": "Hóa Quyền và Hóa Lộc đồng thủ cung Mệnh và các sao mang Hóa Quyền/Hóa Lộc đều không lạc Hãm.",
    "rarityPct": 0.48,
    "frequencyBps": 48,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-025",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            1,
            4,
            7,
            10
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Kình Dương",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_star_count_in",
              "palace": "Mệnh",
              "stars": [
                "Tả Phụ",
                "Hữu Bật",
                "Văn Xương",
                "Văn Khúc",
                "Thiên Khôi",
                "Thiên Việt",
                "Lộc Tồn",
                "Thiên Mã"
              ],
              "min": 1
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Lộc",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Quyền",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Khoa",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Dương Nhận Nhập Miếu (Kình Dương Tứ Mộ)] Kình Dương đắc địa ở Tứ Mộ gặp cát tinh hóa giải: biến sự gai góc, quyết liệt thành nghị lực vượt khó và uy quyền thực thi sắc bén.",
    "actionableAdviceVi": "Hướng sự quyết liệt vào mục tiêu xây dựng và kỷ luật chuyên môn thay vì tranh chấp nhỏ nhặt.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #23 (zh_ziwei_doushu_quanshu.md:918)",
    "hanziOriginal": "辰戌丑未守命遇吉是也。",
    "hanViet": "Thìn Tuất Sửu Mùi thủ Mệnh ngộ cát thị dã.",
    "literalMeaningVi": "Mệnh tại Tứ Mộ (Sửu, Thìn, Mùi, Tuất), có Kình Dương thủ Mệnh và bản cung có ít nhất một cát tinh.",
    "rarityPct": 1.683,
    "frequencyBps": 168,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-026",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            3
          ]
        },
        {
          "op": "star_co_located",
          "stars": [
            "Cự Môn",
            "Thiên Cơ"
          ],
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Cự Cơ Cư Mão] Tư duy phân tích hệ thống (Thiên Cơ) kết hợp năng lực ngôn ngữ, phản biện sắc bén (Cự Môn) tại đất Mộc vượng Mão: hợp tham mưu, luật pháp, giáo dục hoặc công nghệ.",
    "actionableAdviceVi": "Giữ lời nói chân thành và có chứng cứ rõ ràng để tài hùng biện trở thành cầu nối xây dựng.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #24 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:629,919)",
    "hanziOriginal": "見前批注（《骨髓賦》：巨機同宮，公卿之位）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Cự Cơ đồng cung, công khanh chi vị).",
    "literalMeaningVi": "Cự Môn và Thiên Cơ đồng cung thủ Mệnh tại cung Mão (3).",
    "rarityPct": 0.946,
    "frequencyBps": 95,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-027",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Lộc Tồn",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Hóa Lộc",
          "palace": "Mệnh",
          "relation": "opposite"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Minh Lộc Ám Lộc (bản Toàn Thư)] Nội tại có nền tảng tích lũy vững (Lộc Tồn) và môi trường bên ngoài mang lại cơ hội tài lộc (Hóa Lộc đối cung) — phân kỳ với Nam Phái lấy cung Nhị Hợp.",
    "actionableAdviceVi": "Phát huy cả nội lực tiết kiệm lẫn giao lưu hợp tác bên ngoài để gia tăng hiệu suất tài chính.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #25 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:669,920)",
    "hanziOriginal": "見前批注（《骨髓賦》：明祿暗祿，錦上添花）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Minh Lộc Ám Lộc, cẩm thượng thiêm hoa).",
    "literalMeaningVi": "Lộc Tồn thủ Mệnh (Minh Lộc) và đối cung Thiên Di có Hóa Lộc (Ám Lộc) xung chiếu.",
    "rarityPct": 0.702,
    "frequencyBps": 70,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-028",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "sihua_in_palace",
          "transform": "Hóa Khoa",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_relative_palace",
          "star": "Lộc Tồn",
          "palace": "Mệnh",
          "relation": "opposite"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Khoa Minh Ám Lộc] Danh tiếng học thuật và đạo đức nghề nghiệp đi trước (Khoa minh), tài lộc tự nhiên theo sau nhờ uy tín (Lộc ám).",
    "actionableAdviceVi": "Giữ chất lượng chuyên môn và uy tín cá nhân làm gốc, tài lộc sẽ đến bền vững theo đường dài.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貴局 #26 & 骨髓賦 (zh_ziwei_doushu_quanshu.md:628,921)",
    "hanziOriginal": "見前批注（《骨髓賦》：科明祿暗，位列三臺）。",
    "hanViet": "Kiến tiền phê chú (Cốt Tủy Phú: Khoa minh Lộc ám, vị liệt tam thai).",
    "literalMeaningVi": "Hóa Khoa thủ Mệnh (minh) và đối cung Thiên Di (hoặc Tam Phương) có Lộc Tồn (ám).",
    "rarityPct": 0.615,
    "frequencyBps": 62,
    "classicalStatus": "disputed"
  },
  {
    "id": "VM-TT-029",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Liêm Trinh",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "tuanTrung"
            },
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "trietLo"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Sinh Bất Phùng Thời] Hoài bão và lý tưởng cao (Liêm Trinh) dễ trải qua giai đoạn đầu chưa gặp thời hoặc đổi hướng nghề nghiệp so với dự tính ban đầu do tác động của Không Vong.",
    "actionableAdviceVi": "Kiên nhẫn rèn nội lực trong giai đoạn đầu, tránh nóng vội đốt cháy giai đoạn; sau tuổi 30 khi qua vận Triệt/Tuần sẽ vững vàng hơn.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #1 (zh_ziwei_doushu_quanshu.md:927)",
    "hanziOriginal": "命坐空亡逢廉貞是也。",
    "hanViet": "Mệnh tọa Không Vong phùng Liêm Trinh thị dã.",
    "literalMeaningVi": "Cung Mệnh lâm Tuần Không hoặc Triệt Không và có Liêm Trinh tọa thủ.",
    "rarityPct": 2.4,
    "frequencyBps": 240,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-030",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Lộc Tồn",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Lộc",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "tuanTrung"
            },
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "trietLo"
            }
          ]
        },
        {
          "op": "star_co_located",
          "stars": [
            "Địa Không",
            "Địa Kiếp"
          ],
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Lộc Phùng Lưỡng Sát] Tài nguyên dễ biến động mạnh theo chu kỳ lên xuống bất ngờ (Không Kiếp đồng cung chỉ xuất hiện ở giờ Tý hoặc Ngọ), đòi hỏi kỷ luật quản trị rủi ro cực chặt.",
    "actionableAdviceVi": "Phân tách quỹ dự phòng an toàn khỏi dòng vốn mạo hiểm, không dồn toàn lực vào một kênh đầu cơ.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #2 (zh_ziwei_doushu_quanshu.md:928)",
    "hanziOriginal": "祿坐空亡又逢空劫殺星是也。",
    "hanViet": "Lộc tọa Không Vong hựu phùng Không Kiếp sát tinh thị dã.",
    "literalMeaningVi": "Lộc Tồn hoặc Hóa Lộc tọa Mệnh lâm Không Vong, đồng thời gặp cả Địa Không và Địa Kiếp đồng cung Mệnh.",
    "rarityPct": 0.124,
    "frequencyBps": 12,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-031",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "thien_di",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Thiên Mã",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "tuanTrung"
            },
            {
              "op": "palace_has_flag",
              "palace": "Mệnh",
              "flag": "trietLo"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Mã Lạc Không Vong] Nỗ lực dịch chuyển và làm việc nhiều nhưng kết quả ban đầu dễ phân tán, cần học cách chọn đúng điểm neo và tối ưu quy trình.",
    "actionableAdviceVi": "Giảm dàn trải, tập trung vào một hướng đi dài hạn có hệ thống đo lường hiệu quả rõ ràng.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #3 (zh_ziwei_doushu_quanshu.md:929)",
    "hanziOriginal": "馬既落亡，雖祿沖會無用，主奔波。",
    "hanViet": "Mã ký lạc vong, tuy Lộc xung hội vô dụng, chủ bôn ba.",
    "literalMeaningVi": "Thiên Mã thủ Mệnh lâm Tuần Không hoặc Triệt Không, dễ phải bôn ba vất vả mới ổn định.",
    "rarityPct": 2.818,
    "frequencyBps": 282,
    "classicalStatus": "disputed"
  },
  {
    "id": "VM-TT-032",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "or",
          "args": [
            {
              "op": "star_brightness_in",
              "star": "Thái Dương",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Thái Âm",
              "levels": [
                "Hãm"
              ]
            }
          ]
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Cự Môn",
          "palace": "Mệnh"
        },
        {
          "op": "star_brightness_in",
          "star": "Cự Môn",
          "levels": [
            "Hãm"
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Nhật Nguyệt Tàng Huy] Ánh sáng bị che khuất bởi lo âu hoặc thị phi lời nói (Cự Môn hãm): dễ mất nhiều công sức mới được ghi nhận đúng mức.",
    "actionableAdviceVi": "Minh bạch hóa giao tiếp bằng văn bản, rèn tư duy tích cực và tránh suy diễn tiêu cực khi gặp hiểu lầm.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #4 (zh_ziwei_doushu_quanshu.md:930)",
    "hanziOriginal": "日月反背又逢巨暗是也。",
    "hanViet": "Nhật Nguyệt phản bối hựu phùng Cự ám thị dã.",
    "literalMeaningVi": "Thái Dương hoặc Thái Âm thất huy (Hãm địa), đồng thời Tam Phương Tứ Chính cung Mệnh gặp Cự Môn Hãm địa.",
    "rarityPct": 3.371,
    "frequencyBps": 337,
    "classicalStatus": "disputed"
  },
  {
    "id": "VM-TT-033",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Vũ Khúc",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Liêm Trinh",
              "palace": "Thân"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Liêm Trinh",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Vũ Khúc",
              "palace": "Thân"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Tài Dữ Tù Cừu] Sự giằng co giữa thực dụng tài chính (Vũ Khúc) và lý tưởng nguyên tắc nghiêm ngặt (Liêm Trinh), dễ tự tạo áp lực nội tâm trong các quyết định tiền bạc – danh dự.",
    "actionableAdviceVi": "Tách bạch rạch ròi giữa nguyên tắc công việc và mục tiêu tài chính, tìm cân bằng giữa lý tưởng và thực tiễn.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #5 (zh_ziwei_doushu_quanshu.md:931)",
    "hanziOriginal": "武貞同守身命是也。",
    "hanViet": "Vũ Trinh đồng thủ Thân Mệnh thị dã.",
    "literalMeaningVi": "Vũ Khúc (Tài) và Liêm Trinh (Tù) phân thủ hai cung Mệnh và Thân (hai sao này luôn cách nhau 4 cung, không bao giờ đồng cung).",
    "rarityPct": 2.816,
    "frequencyBps": 282,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-034",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Phá Quân",
          "palace": "Mệnh"
        },
        {
          "op": "star_brightness_in",
          "star": "Phá Quân",
          "palace": "Mệnh",
          "levels": [
            "Hãm"
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Phá Quân Cư Hãm (cách Nhất Sinh Cô Bần)] Phá Quân tại Mão/Dậu mang tính bứt phá, ít chịu đi theo lối mòn nên thời trẻ hay thay đổi, tự lập vất vả; rất hợp nghề kỹ nghệ chuyên sâu, cải cách hoặc tự doanh tinh gọn.",
    "actionableAdviceVi": "Xây dựng một tay nghề chuyên môn thật sắc bén và kỷ luật tài chính cá nhân để biến tính cách phá cách thành năng lực đổi mới.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #6 (zh_ziwei_doushu_quanshu.md:932)",
    "hanziOriginal": "謂破守命星陷地是也。",
    "hanViet": "Vị Phá thủ Mệnh tinh hãm địa thị dã.",
    "literalMeaningVi": "Phá Quân thủ Mệnh tại vị trí Hãm địa (Mão hoặc Dậu).",
    "rarityPct": 1.4,
    "frequencyBps": 140,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-035",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_star_count_in",
          "palace": "Mệnh",
          "stars": [
            "Kình Dương",
            "Đà La",
            "Hỏa Tinh",
            "Linh Tinh"
          ],
          "min": 2
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_brightness_in",
              "star": "Kình Dương",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Đà La",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Hỏa Tinh",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            },
            {
              "op": "star_brightness_in",
              "star": "Linh Tinh",
              "palace": "Mệnh",
              "levels": [
                "Hãm"
              ]
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Quân Tử Tại Dã] Người có tài năng và khí tiết nhưng môi trường nhiều va đập, thử thách (Tứ Sát lâm Hãm), dễ cảm thấy tài chưa gặp thời.",
    "actionableAdviceVi": "Rèn bản lĩnh kiên định, chọn môi trường kỹ thuật hoặc chuyên môn độc lập để tránh va chạm chính trị nội bộ.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #7 (zh_ziwei_doushu_quanshu.md:933)",
    "hanziOriginal": "謂四殺守身命而言臨陷地是也。",
    "hanViet": "Vị Tứ Sát thủ Thân Mệnh nhi ngôn lâm hãm địa thị dã.",
    "literalMeaningVi": "Tứ Sát (Kình Dương, Đà La, Hỏa Tinh, Linh Tinh) hội tụ nhiều tại Mệnh/Thân và lâm Hãm địa.",
    "rarityPct": 2.073,
    "frequencyBps": 207,
    "classicalStatus": "disputed"
  },
  {
    "id": "VM-TT-036",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_palace",
          "star": "Lộc Tồn",
          "palace": "Mệnh"
        },
        {
          "op": "sihua_in_palace",
          "transform": "Hóa Lộc",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Địa Không",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Địa Kiếp",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Q.1 · Lưỡng Trùng Hoa Cái] Cơ hội tài lộc lớn đi kèm sự thanh cao hoặc biến động đột ngột (Không/Kiếp); tiền bạc dễ vào rồi ra nếu thiếu cơ chế giữ tài sản.",
    "actionableAdviceVi": "Chuyển hóa lợi nhuận thành tài sản cố định hoặc giá trị tri thức, tránh giữ tiền mặt quá nhiều trong kênh biến động.",
    "classicalSource": "紫微斗數全書 · 卷一 · 定貧賤局 #8 (zh_ziwei_doushu_quanshu.md:934)",
    "hanziOriginal": "謂祿存化祿坐命遇空劫是也。",
    "hanViet": "Vị Lộc Tồn Hóa Lộc tọa Mệnh ngộ Không Kiếp thị dã.",
    "literalMeaningVi": "Song Lộc (Lộc Tồn và Hóa Lộc) đồng tọa Mệnh nhưng gặp Địa Không hoặc Địa Kiếp đồng cung.",
    "rarityPct": 0.093,
    "frequencyBps": 9,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-037",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "HUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Lộc Tồn",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Lộc",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Địa Không",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_palace",
              "star": "Địa Kiếp",
              "palace": "Mệnh"
            },
            {
              "op": "sihua_in_palace",
              "transform": "Hóa Kỵ",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Lộc Phùng Xung Phá & Mã Ngộ Không Vong] Khi cơ hội tài lộc (Lộc) đi kèm yếu tố gây hao tổn hoặc bất ngờ (Không Kiếp, Hóa Kỵ), thành quả dễ đi kèm chi phí ẩn hoặc biến động hợp đồng.",
    "actionableAdviceVi": "Kiểm soát kỹ điều khoản tài chính, tránh chủ quan trước các cơ hội sinh lời quá nhanh.",
    "classicalSource": "紫微斗數全書 · 太微賦 (zh_ziwei_doushu_quanshu.md:134)",
    "hanziOriginal": "祿逢沖破，吉處藏凶。馬遇空亡，終身奔走。",
    "hanViet": "Lộc phùng xung phá, cát xứ tàng hung. Mã ngộ Không Vong, chung thân bôn tẩu.",
    "literalMeaningVi": "Lộc gặp Không Kiếp hoặc Hóa Kỵ xung phá thì trong cái tốt ẩn chứa rủi ro; Thiên Mã gặp Không Vong dễ suốt đời bôn ba vất vả.",
    "rarityPct": 3.585,
    "frequencyBps": 358,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-038",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "tai",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Mã",
          "palace": "Mệnh"
        },
        {
          "op": "or",
          "args": [
            {
              "op": "star_in_tam_phuong",
              "star": "Lộc Tồn",
              "palace": "Mệnh"
            },
            {
              "op": "star_in_tam_phuong",
              "star": "Hóa Lộc",
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Lộc Mã Giao Trì] Tài lộc phát sinh từ sự năng động, giao thương, dịch chuyển và kết nối thị trường rộng lớn.",
    "actionableAdviceVi": "Ưu tiên công việc cần di chuyển, thương mại liên vùng hoặc mở rộng hợp tác quốc tế.",
    "classicalSource": "紫微斗數全書 · 太微賦 (zh_ziwei_doushu_quanshu.md:137)",
    "hanziOriginal": "日月最嫌反背，祿馬最喜交馳。",
    "hanViet": "Nhật Nguyệt tối hiềm phản bối, Lộc Mã tối hỉ giao trì.",
    "literalMeaningVi": "Nhật Nguyệt kỵ nhất phản bối thất huy; Lộc và Mã ưa nhất cùng hội họp tương trì trong Tam Phương.",
    "rarityPct": 18.5,
    "frequencyBps": 1850,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-039",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                6
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thái Dương",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                0
              ]
            },
            {
              "op": "star_co_located",
              "stars": [
                "Thái Âm",
                "Thiên Đồng"
              ],
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Nhật Lệ Trung Thiên & Thủy Trừng Quế Ngạc] Một bên là khí phách lãnh đạo quang minh (Nhật cư Ngọ), một bên là trí tuệ thanh liêm, thâm trầm và tài tham mưu trung thực (Nguyệt cư Tý).",
    "actionableAdviceVi": "Giữ vững đạo đức nghề nghiệp và sự minh bạch; đây là thế cách càng làm lâu năm càng có uy tín cao.",
    "classicalSource": "紫微斗數全書 · 太微賦 (zh_ziwei_doushu_quanshu.md:151-152)",
    "hanziOriginal": "太陽居午，謂之日麗中天，有專權之貴，敵國之富。太陰居子，號曰水澄桂萼，得清要之職，忠諫之材。",
    "hanViet": "Thái Dương cư Ngọ, vị chi Nhật Lệ Trung Thiên... Thái Âm cư Tý, hiệu viết Thủy Trừng Quế Ngạc...",
    "literalMeaningVi": "Thái Dương tại Ngọ rực rỡ giữa trời; Thái Âm tại Tý (nhất là đồng cung Thiên Đồng) thanh khiết liêm chính.",
    "rarityPct": 1.455,
    "frequencyBps": 146,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-040",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "phu_the",
    "polarity": "HUNG",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                0,
                11
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Tham Lang",
              "palace": "Mệnh"
            }
          ]
        },
        {
          "op": "star_co_located",
          "stars": [
            "Thiên Hình",
            "Tham Lang"
          ],
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Phiếm Thủy Đào Hoa & Phong Lưu Thái Trượng] Sức hút giao tiếp, nghệ thuật và cảm xúc rất mạnh nhưng dễ vướng rắc rối tình cảm nếu thiếu kỷ luật ranh giới.",
    "actionableAdviceVi": "Chuyển hóa sức hấp dẫn thành tài năng nghệ thuật, ngoại giao và giữ ranh giới rõ ràng trong quan hệ.",
    "classicalSource": "紫微斗數全書 · 太微賦 (zh_ziwei_doushu_quanshu.md:155)",
    "hanziOriginal": "貪居亥子，名為泛水桃花。刑遇貪狼，號曰風流彩杖。",
    "hanViet": "Tham cư Hợi Tý, danh vi Phiếm Thủy Đào Hoa. Hình ngộ Tham Lang, hiệu viết Phong Lưu Thái Trượng.",
    "literalMeaningVi": "Tham Lang tại Hợi hoặc Tý (Thủy địa) gọi là Phiếm Thủy Đào Hoa; Thiên Hình gặp Tham Lang gọi là Phong Lưu Thái Trượng.",
    "rarityPct": 2.156,
    "frequencyBps": 216,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-041",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "thien_di",
    "polarity": "HUNG",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Thất Sát",
            "Liêm Trinh"
          ],
          "palace": "Mệnh"
        },
        {
          "op": "star_co_located",
          "stars": [
            "Thất Sát",
            "Liêm Trinh"
          ],
          "palace": "Thiên Di"
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                0,
                11
              ]
            },
            {
              "op": "star_co_located",
              "stars": [
                "Phá Quân",
                "Văn Khúc"
              ],
              "palace": "Mệnh"
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Sát Liêm Đồng Vị & Phá Quân Ám Diệu] Cảnh báo cổ thư về tính xung động khi di chuyển xa hoặc chủ quan trong giao thông, sông nước khi Sát–Liêm hoặc Phá–Khúc gặp sát kỵ.",
    "actionableAdviceVi": "Tuyệt đối tuân thủ an toàn giao thông, quản trị căng thẳng tinh thần và kiểm tra kỹ bảo hiểm/an toàn lao động.",
    "classicalSource": "紫微斗數全書 · 太微賦 (zh_ziwei_doushu_quanshu.md:156)",
    "hanziOriginal": "七殺廉貞同位，路上埋屍。破軍暗曜同鄉，水中作塚。",
    "hanViet": "Thất Sát Liêm Trinh đồng vị, lộ thượng mai thi. Phá Quân ám diệu đồng hương, thủy trung tác trủng.",
    "literalMeaningVi": "Thất Sát – Liêm Trinh đồng cung tại Sửu/Mùi (nhất là cung Thiên Di/Mệnh); Phá Quân gặp Văn Khúc/Liêm Trinh tại Tý/Hợi cần đề phòng tai nạn sông nước và nóng nảy.",
    "rarityPct": 2.984,
    "frequencyBps": 298,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-042",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "star_co_located",
          "stars": [
            "Thái Dương",
            "Văn Xương"
          ],
          "palace": "Quan Lộc"
        },
        {
          "op": "star_co_located",
          "stars": [
            "Thái Âm",
            "Văn Khúc"
          ],
          "palace": "Phu Thê"
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Nhật Hội Xương Tại Quan & Nguyệt Hội Khúc Tại Thê] Sự nghiệp sáng rõ nhờ học thức chính quy (Nhật–Xương tại Quan) hoặc gia đạo êm ấm, bạn đời tinh tế, đồng điệu tri thức nghệ thuật (Nguyệt–Khúc tại Phu Thê).",
    "actionableAdviceVi": "Đầu tư vào bằng cấp, nghiên cứu chuẩn mực và nuôi dưỡng giao tiếp tinh tế trong hôn nhân.",
    "classicalSource": "紫微斗數全書 · 太微賦 (zh_ziwei_doushu_quanshu.md:159-160)",
    "hanziOriginal": "太陽會文昌於官祿，皇殿朝班，富貴全美。太陰會文曲於妻宮，蟾宮折桂，文章全盛。",
    "hanViet": "Thái Dương hội Văn Xương ư Quan Lộc, hoàng điện triều ban, phú quý toàn mỹ. Thái Âm hội Văn Khúc ư Thê cung, thiềm cung chiết quế, văn chương toàn thịnh.",
    "literalMeaningVi": "Thái Dương hội Văn Xương tại Quan Lộc chủ hiển đạt công danh; Thái Âm hội Văn Khúc tại Phu Thê chủ văn tài xuất sắc và phối ngẫu thanh nhã.",
    "rarityPct": 1.268,
    "frequencyBps": 127,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-043",
    "silo": "toan-thu",
    "stratum": 1,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "vo_chinh_dieu",
      "palace": "Mệnh",
      "value": true
    },
    "claimVi": "[Toàn Thư Phú · Mệnh Vô Chính Diệu] Cung Mệnh Vô Chính Diệu mang tính thích ứng cao như 'tấm gương phản chiếu' chính tinh từ đối cung Thiên Di; không cố định một khuôn mẫu mà linh hoạt theo môi trường và quý nhân.",
    "actionableAdviceVi": "Chọn môi trường, người thầy và cộng sự tốt làm điểm tựa định hướng từ sớm; cân nhắc lập nghiệp xa quê hoặc cộng tác đa ngành.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:612)",
    "hanziOriginal": "命無正曜，夭折孤貧。吉有凶星，美玉瑕玷。",
    "hanViet": "Mệnh vô chính diệu, yểu chiết cô bần. Cát hữu hung tinh, mỹ ngọc hà điếm.",
    "literalMeaningVi": "Cung Mệnh không có chính tinh (cần mượn sao đối cung Thiên Di và xét Tuần/Triệt/Tam Không); cát tinh lẫn hung tinh như ngọc đẹp có vết.",
    "rarityPct": 16.343,
    "frequencyBps": 1634,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-044",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "star_in_palace",
              "star": "Thất Sát",
              "palace": "Mệnh"
            },
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                0,
                2,
                6,
                8
              ]
            }
          ]
        },
        {
          "op": "star_co_located",
          "stars": [
            "Tử Vi",
            "Thiên Phủ"
          ],
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Thất Sát Triều Đẩu & Tử Phủ Đồng Cung] Câu phú nền tảng khẳng định hai trục quý cách: uy dũng tiên phong (Thất Sát Triều Đẩu) và đức độ bao quát bền vững (Tử Phủ Đồng Cung).",
    "actionableAdviceVi": "Phát huy tinh thần trách nhiệm với cộng đồng và giữ tầm nhìn dài hạn.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:625)",
    "hanziOriginal": "七殺朝斗爵祿榮昌，紫府同宮終身福厚。",
    "hanViet": "Thất Sát triều đẩu tước lộc vinh xương, Tử Phủ đồng cung chung thân phúc hậu.",
    "literalMeaningVi": "Thất Sát thủ Mệnh ở Tý Ngọ Dần Thân thì vinh xương; Tử Vi Thiên Phủ đồng cung (tại Dần Thân) suốt đời phúc dày.",
    "rarityPct": 4.383,
    "frequencyBps": 438,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-045",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Cơ",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thái Âm",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Đồng",
          "palace": "Mệnh"
        },
        {
          "op": "star_in_tam_phuong",
          "star": "Thiên Lương",
          "palace": "Mệnh"
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Cơ Nguyệt Đồng Lương (và Sát Phá Xuất Ngoại)] Tổ hợp Cơ Nguyệt Đồng Lương đại diện cho trí tuệ lập kế hoạch, quản trị vận hành, nghiên cứu, giáo dục và làm việc trong tổ chức quy chuẩn.",
    "actionableAdviceVi": "Phát huy thế mạnh phân tích quy trình, cố vấn chuyên môn và xây dựng sự nghiệp ổn định trong tổ chức lớn.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:635)",
    "hanziOriginal": "七殺破軍宜出外，機月同梁作吏人。",
    "hanViet": "Thất Sát Phá Quân nghi xuất ngoại, Cơ Nguyệt Đồng Lương tác lại nhân.",
    "literalMeaningVi": "Thất Sát – Phá Quân hợp lập nghiệp phương xa; Thiên Cơ – Thái Âm – Thiên Đồng – Thiên Lương hội Tam Phương hợp làm công chức, tham mưu, chuyên viên hệ thống.",
    "rarityPct": 12.436,
    "frequencyBps": 1244,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-046",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "TRUNG",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            0,
            6
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Cự Môn",
          "palace": "Mệnh"
        },
        {
          "op": "palace_major_count",
          "palace": "Mệnh",
          "exact": 1
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Thạch Trung Ẩn Ngọc (Cự Môn Tý Ngọ)] Tài năng thâm sâu nhưng thời trẻ ít phô trương hoặc cần qua thử thách kỷ luật ('đẽo đá tìm ngọc') mới tỏa sáng rực rỡ ở tuổi trung niên.",
    "actionableAdviceVi": "Kiên trì trau dồi chuyên môn thực chất, hạn chế tranh luận hơn thua nhất thời.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:669)",
    "hanziOriginal": "子午巨門石中隱玉，明祿暗祿錦上添花。",
    "hanViet": "Tý Ngọ Cự Môn thạch trung ẩn ngọc, Minh Lộc Ám Lộc cẩm thượng thiêm hoa.",
    "literalMeaningVi": "Cự Môn thủ Mệnh tại Tý hoặc Ngọ ví như ngọc ẩn trong đá, cần mài giũa (gặp Khoa Quyền Lộc) mới phát sáng.",
    "rarityPct": 1.392,
    "frequencyBps": 139,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-047",
    "silo": "toan-thu",
    "stratum": 1,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "or",
      "args": [
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                10
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Thiên Đồng",
              "palace": "Mệnh"
            },
            {
              "op": "year_stem_in",
              "stems": [
                3
              ]
            }
          ]
        },
        {
          "op": "and",
          "args": [
            {
              "op": "palace_branch_in",
              "palace": "Mệnh",
              "branches": [
                4,
                10
              ]
            },
            {
              "op": "star_in_palace",
              "star": "Cự Môn",
              "palace": "Mệnh"
            },
            {
              "op": "year_stem_in",
              "stems": [
                7
              ]
            }
          ]
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Phản Bối Hóa Cát (Tuổi Đinh / Tuổi Tân)] Minh chứng kinh điển của phép 'Phản vi kỳ cách': sao lạc Hãm địa nhưng đắc Tứ Hóa bản mệnh chuyển hóa áp lực thành động lực bứt phá lớn.",
    "actionableAdviceVi": "Không bi quan trước vị trí hãm địa; hãy tận dụng đòn bẩy Tứ Hóa của năm sinh để tạo khác biệt.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:672-673)",
    "hanziOriginal": "天同戌宮為反背，丁人化吉主大貴。巨門辰戌為陷地，辛人化吉祿崢嶸。",
    "hanViet": "Thiên Đồng Tuất cung vi phản bối, Đinh nhân hóa cát chủ đại quý. Cự Môn Thìn Tuất vi hãm địa, Tân nhân hóa cát lộc tranh vanh.",
    "literalMeaningVi": "Thiên Đồng ở Tuất là thế phản bối nhưng người tuổi Đinh hóa cát (Quyền/Khoa) lại đại quý; Cự Môn ở Thìn Tuất Hãm địa nhưng người tuổi Tân hóa Lộc lại phát mạnh.",
    "rarityPct": 0.275,
    "frequencyBps": 28,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-048",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "menh",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            6
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Tử Vi",
          "palace": "Mệnh"
        },
        {
          "op": "palace_major_count",
          "palace": "Mệnh",
          "exact": 1
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Tử Vi Cư Ngọ (Cực Hướng Ly Minh)] Đế tinh tọa vị chính Nam quang minh: phong thái đĩnh đạc, năng lực dẫn dắt tầm vĩ mô và giữ trọng trách đứng đầu.",
    "actionableAdviceVi": "Rèn sự khiêm tốn và minh bạch trong dùng người để giữ vững uy tín lâu dài.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:626)",
    "hanziOriginal": "紫微居午無殺湊，位至三公。",
    "hanViet": "Tử Vi cư Ngọ vô sát thấu, vị chí tam công.",
    "literalMeaningVi": "Tử Vi độc thủ Mệnh tại Ngọ (Ly phương quang minh), không bị sát tinh nặng xung phá thì phẩm vị rất cao.",
    "rarityPct": 0.911,
    "frequencyBps": 91,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-049",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "quan",
    "polarity": "CAT",
    "when": {
      "op": "star_co_located",
      "stars": [
        "Cự Môn",
        "Thái Dương"
      ],
      "palace": "Mệnh"
    },
    "claimVi": "[Toàn Thư Phú · Cự Nhật Đồng Cung (Dần Thân)] Ánh sáng Thái Dương xua tan ám khí của Cự Môn: tài diễn thuyết, giảng dạy, ngoại giao và truyền đạt tri thức sâu sắc.",
    "actionableAdviceVi": "Tận dụng thế mạnh ngôn ngữ và truyền thông minh bạch trong giảng dạy, tư vấn hoặc đối ngoại.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:632)",
    "hanziOriginal": "巨日同宮，官封三代。",
    "hanViet": "Cự Nhật đồng cung, quan phong tam đại.",
    "literalMeaningVi": "Cự Môn và Thái Dương đồng cung thủ Mệnh (tại Dần hoặc Thân).",
    "rarityPct": 1.325,
    "frequencyBps": 132,
    "classicalStatus": "verified"
  },
  {
    "id": "VM-TT-050",
    "silo": "toan-thu",
    "stratum": 2,
    "domain": "phuc",
    "polarity": "CAT",
    "when": {
      "op": "and",
      "args": [
        {
          "op": "palace_branch_in",
          "palace": "Mệnh",
          "branches": [
            6
          ]
        },
        {
          "op": "star_in_palace",
          "star": "Thiên Lương",
          "palace": "Mệnh"
        },
        {
          "op": "palace_major_count",
          "palace": "Mệnh",
          "exact": 1
        }
      ]
    },
    "claimVi": "[Toàn Thư Phú · Lương Cư Ngọ Vị (Thọ Tinh Nhập Miếu)] Thiên Lương miếu địa tại Ngọ biểu trưng cho phẩm hạnh ngay thẳng, tinh thần bảo trợ, hợp y dược, giáo dục, giám sát hoặc tư vấn đạo đức nghề nghiệp.",
    "actionableAdviceVi": "Giữ nguyên tắc công tâm nhưng cần mềm dẻo trong góp ý để không tạo cảm giác giáo điều.",
    "classicalSource": "紫微斗數全書 · 斗數骨髓賦 (zh_ziwei_doushu_quanshu.md:640)",
    "hanziOriginal": "梁居午位，官資清顯。",
    "hanViet": "Lương cư Ngọ vị, quan tư thanh hiển.",
    "literalMeaningVi": "Thiên Lương độc thủ Mệnh tại cung Ngọ (Miếu địa) thì danh vọng thanh cao, chính trực.",
    "rarityPct": 0.818,
    "frequencyBps": 82,
    "classicalStatus": "verified"
  }
];

export function buildCat2bToanThu49Rules() {
  return RULES;
}
