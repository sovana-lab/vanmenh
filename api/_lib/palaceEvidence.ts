import type { VanmenhRuleIR } from '@vanmenh/kb';
import { reviewTanBien } from './tanBien.js';

// Topic locators from kb/brightness-review.csv, not proof of the old prose.
// Repeated section numbers in this edition must be read with the star name.
const TAT_ACH_CULTURAL_SOURCE =
  'Quy ước vị trí cung Tật Ách (tham chiếu văn hóa, không trích dẫn mục II.11)';

const topics: Record<string, Record<string,string>> = {
  'Mệnh': {"Tử Vi": "4.2.1", "Thiên Cơ": "4.2.6", "Thái Dương": "4.2.5", "Vũ Khúc": "4.2.4", "Thiên Đồng": "4.2.3", "Liêm Trinh": "4.2.2", "Thiên Phủ": "4.2.7", "Thái Âm": "4.2.8", "Tham Lang": "4.2.9", "Cự Môn": "4.2.10", "Thiên Tướng": "4.2.11", "Thiên Lương": "4.2.12", "Thất Sát": "4.2.13", "Phá Quân": "4.2.14"},
  'Quan Lộc': {"Tử Vi": "8.1", "Thiên Cơ": "8.6", "Thái Dương": "8.5", "Vũ Khúc": "8.4", "Thiên Đồng": "8.3", "Liêm Trinh": "8.2", "Thiên Phủ": "8.7", "Thái Âm": "8.8", "Tham Lang": "8.9", "Cự Môn": "8.10", "Thiên Tướng": "8.11", "Thiên Lương": "8.12", "Thất Sát": "8.13", "Phá Quân": "8.14"},
  'Tài Bạch': {"Tử Vi": "12.1", "Thiên Cơ": "12.6", "Thái Dương": "12.5", "Vũ Khúc": "12.4", "Thiên Đồng": "12.3", "Liêm Trinh": "12.2", "Thiên Phủ": "12.7", "Thái Âm": "12.8", "Tham Lang": "12.9", "Cự Môn": "12.10", "Thiên Tướng": "12.11", "Thiên Lương": "12.12", "Thất Sát": "12.13", "Phá Quân": "12.14"},
  'Phu Thê': {"Tử Vi": "14.1", "Thiên Cơ": "14.6", "Thái Dương": "14.5", "Vũ Khúc": "14.4", "Thiên Đồng": "14.3", "Liêm Trinh": "14.2", "Thiên Phủ": "14.7", "Thái Âm": "14.8", "Tham Lang": "14.9", "Cự Môn": "14.10", "Thiên Tướng": "14.11", "Thiên Lương": "14.12", "Thất Sát": "14.13", "Phá Quân": "14.14"},
  'Điền Trạch': {"Tử Vi": "7.1", "Thiên Cơ": "7.6", "Thái Dương": "7.5", "Vũ Khúc": "7.4", "Thiên Đồng": "7.3", "Liêm Trinh": "7.2", "Thiên Phủ": "7.7", "Thái Âm": "7.8", "Tham Lang": "7.8", "Cự Môn": "7.9", "Thiên Tướng": "7.10", "Thiên Lương": "7.11", "Thất Sát": "7.13", "Phá Quân": "7.14"},
  'Phúc Đức': {"Tử Vi": "6.1.1", "Thiên Cơ": "6.1.6", "Thái Dương": "6.1.5", "Vũ Khúc": "6.1.4", "Thiên Đồng": "6.1.3", "Liêm Trinh": "6.1.2", "Thiên Phủ": "6.1.7", "Thái Âm": "6.1.8", "Tham Lang": "6.1.9", "Cự Môn": "6.1.10", "Thiên Tướng": "6.1.11", "Thiên Lương": "6.1.12", "Thất Sát": "6.1.13", "Phá Quân": "6.1.14"},
  'Thiên Di': {"Tử Vi": "10.1", "Thiên Cơ": "10.6", "Thái Dương": "10.5", "Vũ Khúc": "10.4", "Thiên Đồng": "10.3", "Liêm Trinh": "10.2", "Thiên Phủ": "10.7", "Thái Âm": "10.8", "Tham Lang": "10.9", "Cự Môn": "10.10", "Thiên Tướng": "10.11", "Thiên Lương": "10.12", "Thất Sát": "10.13", "Phá Quân": "10.14"},
  'Tật Ách': {"Tử Vi": "11.1.1", "Thiên Cơ": "11.2.5", "Thái Dương": "11.2.4", "Vũ Khúc": "11.2.3", "Thiên Đồng": "11.2.2", "Liêm Trinh": "11.2.1", "Thiên Phủ": "11.1.1", "Thái Âm": "11.2.6", "Tham Lang": "11.2.7", "Cự Môn": "11.2.8", "Thiên Tướng": "11.2.9", "Thiên Lương": "11.2.10", "Thất Sát": "11.2.11", "Phá Quân": "11.2.12"},
  'Huynh Đệ': {"Tử Vi": "15.2.1", "Thiên Cơ": "15.2.6", "Thái Dương": "15.2.5", "Vũ Khúc": "15.2.4", "Thiên Đồng": "15.2.3", "Liêm Trinh": "15.2.2", "Thiên Phủ": "15.2.7", "Thái Âm": "15.2.8", "Tham Lang": "15.2.9", "Cự Môn": "15.2.10", "Thiên Tướng": "15.2.11", "Thiên Lương": "15.2.12", "Thất Sát": "15.2.13", "Phá Quân": "15.2.14"},
  'Tử Tức': {"Tử Vi": "13.2.1", "Thiên Cơ": "13.3.6", "Thái Dương": "13.2.5", "Vũ Khúc": "13.2.4", "Thiên Đồng": "13.2.3", "Liêm Trinh": "13.2.2", "Thiên Phủ": "13.3.7", "Thái Âm": "13.3.8", "Tham Lang": "13.3.9", "Cự Môn": "13.3.10", "Thiên Tướng": "13.3.11", "Thiên Lương": "13.3.12", "Thất Sát": "13.3.13", "Phá Quân": "13.3.14"},
  'Nô Bộc': {"Tử Vi": "9.1", "Thiên Cơ": "9.1", "Thái Dương": "9.1", "Vũ Khúc": "9.1", "Thiên Đồng": "9.1", "Liêm Trinh": "9.1", "Thiên Phủ": "9.1", "Thái Âm": "9.1", "Tham Lang": "9.1", "Cự Môn": "9.1", "Thiên Tướng": "9.1", "Thiên Lương": "9.1", "Thất Sát": "9.1", "Phá Quân": "9.1"},
  'Phụ Mẫu': {"Tử Vi": "5.2.1", "Thiên Cơ": "5.2.6", "Thái Dương": "5.2.5", "Vũ Khúc": "5.2.4", "Thiên Đồng": "5.2.3", "Liêm Trinh": "5.2.2", "Thiên Phủ": "5.2.7", "Thái Âm": "5.2.8", "Tham Lang": "5.2.9", "Cự Môn": "5.2.10", "Thiên Tướng": "5.2.11", "Thiên Lương": "5.2.12", "Thất Sát": "5.2.13", "Phá Quân": "5.2.14"},
};

const qualifications: Record<string,string> = {
  'VM-CC-001': 'Tử Vi, Thiên Phủ, Vũ Khúc và Thiên Tướng cùng hội Mệnh. Khi xét thượng cách, sách còn yêu cầu độ sáng của sao, nhóm sao hội hợp, quan hệ Mệnh–Cục và âm dương thuận lý.',
  'VM-CC-009': 'Thiên Phủ tọa Tài Bạch và có Địa Không hoặc Địa Kiếp hội về. Cần xét độ sáng và các sao đi cùng trước khi nhận xét khả năng giữ tiền.',
  'VM-CC-017': 'Thất Sát, Phá Quân và Tham Lang hội Mệnh, trong đó có ít nhất một sao miếu hoặc vượng tọa Mệnh. Mục luận về uy dũng của sách còn xét Thân và các sát tinh sáng hội hợp.',
  'VM-CC-018': 'Thất Sát, Phá Quân và Tham Lang hội Mệnh, có Phá Quân hoặc Tham Lang hãm tại Mệnh và có Kình Dương hoặc Địa Kiếp hội về. Điều kiện này chưa xét các sao của hạn đang xem.',
  'VM-CC-019': 'Tham Lang sáng tại Tài Bạch có Hỏa Tinh hội về. Mục 19.2.9 xét Mệnh hoặc Quan Lộc, không xác lập lợi tài ở đây.',
  'VM-CC-020': 'Tham Lang miếu hoặc vượng gặp Linh Tinh đồng cung tại Mệnh. Mục 4.2.9 nhấn mạnh tài ứng biến, không bảo đảm thành công.',
  'VM-CC-043': 'Mệnh có chính tinh sáng gặp Triệt. Cần xét riêng tổ hợp sao trước khi nhận xét về giai đoạn đầu đời.',
  'VM-CC-044': 'Mệnh có chính tinh hãm gặp Tuần hoặc Triệt. Chưa đủ căn cứ để chuyển kết luận cả cung sang thuận lợi.',
  'VM-CC-045': 'Tật Ách gặp Tuần hoặc Triệt. Không dùng dấu hiệu này để suy đoán bệnh hoặc bảo đảm sức khỏe.',
  'VM-CC-050': 'Hóa Kỵ cùng cung với ít nhất một trong ba sao Kình Dương, Đà La hoặc Thiên Hình tại Tật Ách. Lá số không cho biết tình trạng thể chất hay bất kỳ nguy cơ y tế nào.',
  'VM-CC-047': 'Điền Trạch gặp Tuần. Mục 7.32 và 7.33 phân biệt trường hợp có thêm Triệt đồng cung.',
  'VM-CC-066': 'Mệnh có chính tinh sáng gặp Tuần hoặc Triệt. Chưa thể từ đó kết luận giai đoạn sau sẽ thuận hơn.',
  'VM-CC-067': 'Tuần hoặc Triệt gặp chính tinh hãm tại Mệnh. Cần xét riêng sao và vị trí, không mặc định đổi hung thành cát.',
  'VM-CC-068': 'Mệnh và Thân gặp Tuần, Triệt. Cần xét các sao tại từng cung trước khi nhận xét về đường đời.',
};

const additionalLimits: Record<string, {claim: string; source: string}> = {
  'VM-CR-025': {
    claim: 'Thái Dương hãm tại Mệnh hoặc Tật Ách, và tháng Bát Tự thuộc nhóm Hợi, Tý, Sửu. Tổ hợp này không xác định triệu chứng hay chức năng cơ thể.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-026': {
    claim: 'Tật Ách có ít nhất một trong Liêm Trinh, Hỏa Tinh, Linh Tinh, và tháng Bát Tự thuộc nhóm Tỵ, Ngọ, Mùi. Tổ hợp này không xác định triệu chứng hay chức năng cơ thể.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-027': {
    claim: 'Tật Ách có Thái Âm hoặc Thiên Đồng hãm, và tháng Bát Tự thuộc nhóm Hợi, Tý, Sửu. Tổ hợp này không xác định triệu chứng hay chức năng cơ thể.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-028': {
    claim: 'Tật Ách có Vũ Khúc hoặc Thất Sát, và tháng Bát Tự thuộc nhóm Tỵ, Ngọ, Mùi. Tổ hợp này không xác định triệu chứng hay chức năng cơ thể.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-029': {
    claim: 'Tật Ách có Thiên Cơ hoặc Tham Lang hãm, và tháng Bát Tự thuộc nhóm Thân, Dậu, Tuất. Tổ hợp này không xác định triệu chứng hay chức năng cơ thể.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-030': {
    claim: 'Tật Ách có Tử Vi hoặc Thiên Phủ, và tháng Bát Tự thuộc nhóm Dần, Mão, Thìn. Tổ hợp này không xác định triệu chứng hay chức năng cơ thể.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-031': {
    claim: 'Thiên Lương miếu hoặc vượng tại Phúc Đức và Bát Tự được phân loại cân bằng. Tổ hợp này không xác định khả năng phục hồi hay tuổi thọ.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-032': {
    claim: 'Hóa Kỵ tại Phúc Đức và Bát Tự được phân loại thân nhược. Tổ hợp này không xác định tình trạng thần kinh hay mức độ lo âu.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CR-033': {
    claim: 'Tật Ách có Tuần hoặc Triệt và Bát Tự được phân loại thân vượng. Tổ hợp này không xác định sức đề kháng hay kết quả điều trị.',
    source: 'Tổng hợp của ứng dụng · Tử Vi và Bát Tự',
  },
  'VM-CC-052': {
    claim: 'Tuổi Canh có Thiên Đồng hội Phúc Đức. Theo bảng Tứ Hóa Toàn Thư, Thiên Đồng hóa Kỵ; bảng an sao không xác lập riêng tình trạng lo nghĩ hay mất ngủ.',
    source: 'Đối chiếu giới hạn · Tử Vi Đẩu Số Toàn Thư, An Tứ Hóa Tinh',
  },
  'VM-CC-054': {
    claim: 'Tuổi Canh có Thái Âm hội Tài Bạch. Theo bảng Tứ Hóa Toàn Thư, Thái Âm hóa Khoa; bảng an sao không xác lập khả năng đầu tư hay tích lũy.',
    source: 'Đối chiếu giới hạn · Tử Vi Đẩu Số Toàn Thư, An Tứ Hóa Tinh',
  },
  'VM-CC-056': {
    claim: 'Tuổi Canh có Thái Âm hội Mệnh. Theo bảng Tứ Hóa Toàn Thư, Thái Âm hóa Khoa; bảng an sao không xác lập uy tín học thuật hay sự trợ giúp của một người cụ thể.',
    source: 'Đối chiếu giới hạn · Tử Vi Đẩu Số Toàn Thư, An Tứ Hóa Tinh',
  },
  'VM-CC-058': {
    claim: 'Tuổi Canh có Thiên Đồng hội Mệnh. Theo bảng Tứ Hóa Toàn Thư, Thiên Đồng hóa Kỵ; bảng an sao không xác lập khó khăn ở một giai đoạn đời cụ thể.',
    source: 'Đối chiếu giới hạn · Tử Vi Đẩu Số Toàn Thư, An Tứ Hóa Tinh',
  },
  'VM-CC-060': {
    claim: 'Tuổi Canh có Thái Âm tại Điền Trạch. Theo bảng Tứ Hóa Toàn Thư, Thái Âm hóa Khoa; bảng an sao không xác lập đặc điểm nhà ở hay quan hệ gia đình.',
    source: 'Đối chiếu giới hạn · Tử Vi Đẩu Số Toàn Thư, An Tứ Hóa Tinh',
  },
  'VM-CC-012': {
    claim: 'Thiên Cơ và Thiên Lương hội Quan Lộc, có Hóa Khoa hoặc Hóa Quyền tại cung. Chỉ riêng điều kiện này chưa xác định nghề hay vị trí chuyên môn.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 8.6, 8.12 và 8.27–8.28',
  },
  'VM-CC-016': {
    claim: 'Thiên Đồng và Thiên Lương hội Phúc Đức, không có Hóa Kỵ tại cung. Cần xét riêng sao tọa thủ và các sao đi cùng khi đọc về nền tảng gia đình.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 6.1.3 và 6.1.12',
  },
  'VM-CC-042': {
    claim: 'Văn Xương hoặc Văn Khúc cùng Hóa Kỵ tại Quan Lộc. Kiểm tra kỹ nội dung văn bản là gợi ý thực hành, không phải dự báo sẽ gặp sự cố hợp đồng.',
    source: 'Đối chiếu giới hạn · Toàn Thư dòng 2345, khác vị trí, tổ hợp và điều kiện can',
  },
  'VM-CC-008': {
    claim: 'Tử Vi và Thiên Tướng đồng cung Quan Lộc tại Thìn hoặc Tuất. Sách nhắc khả năng tổ chức và lưu ý có thể lấn quyền người trên.',
    source: 'Diễn giải theo Tân Biên II mục 8.1',
  },
  'VM-CC-021': {
    claim: 'Liêm Trinh và Thiên Tướng đồng cung Quan Lộc tại Tý hoặc Ngọ. Sách luận thuận về danh chức và sự kính trọng.',
    source: 'Diễn giải theo Tân Biên II mục 8.2',
  },
  'VM-CC-022': {
    claim: 'Vũ Khúc và Thất Sát đồng cung Quan Lộc tại Mão hoặc Dậu. Sách nhắc thành tựu trong võ nghiệp cùng khả năng thăng giáng thất thường.',
    source: 'Diễn giải theo Tân Biên II mục 8.4',
  },
  'VM-CC-002': {
    claim: 'Tử Vi và Thiên Phủ đồng cung Mệnh. Sách yêu cầu xét thêm địa chi và sao hội hợp trước khi luận chi tiết.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 4.2.1',
  },
  'VM-CC-007': {
    claim: 'Vũ Khúc và Thiên Phủ đồng cung Tài Bạch. Sách luận thuận về khả năng tạo và giữ tài sản.',
    source: 'Diễn giải theo Tân Biên II mục 12.7',
  },
  'VM-CC-013': {
    claim: 'Thiên Đồng và Thái Âm đồng cung Mệnh tại Tý. Sách luận tổ hợp này sáng và thuận, đồng thời xét thêm các sao hội hợp.',
    source: 'Diễn giải theo Tân Biên II mục 4.2.3',
  },
  'VM-CC-015': {
    claim: 'Thiên Cơ và Thái Âm đồng cung Mệnh tại Dần hoặc Thân, Thái Âm ở mức hãm. Cần xét riêng từng địa chi và các sao hội hợp.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 4.2.6',
  },
  'VM-CC-014': {
    claim: 'Thiên Đồng và Thiên Lương đồng cung Mệnh tại Dần hoặc Thân. Sách luận đây là tổ hợp sáng và thuận về phúc lộc.',
    source: 'Diễn giải theo Tân Biên II mục 4.2.3',
  },
  'VM-CC-023': {
    claim: 'Tử Vi và Thất Sát đồng cung Mệnh. Tại Tỵ hoặc Hợi, sách phân biệt trường hợp gặp Tuần, Triệt với trường hợp có Hóa Quyền đồng cung.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 4.2.1',
  },
  'VM-CC-024': {
    claim: 'Liêm Trinh và Tham Lang đồng cung Phu Thê. Sách luận đây là tổ hợp cần lưu ý bất hòa và sự ổn định trong quan hệ.',
    source: 'Diễn giải theo điều kiện trong Tân Biên II mục 14.2',
  },
  'VM-CC-025': {
    claim: 'Thái Dương và Thái Âm hội Mệnh. Điều kiện hiện tại chưa xác nhận độ sáng của từng sao ở cung chiếu, nên cần xét thêm trước khi luận Nhật Nguyệt sáng.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 4.2.5',
  },
  'VM-CC-026': {
    claim: 'Thái Dương hãm tọa Mệnh và có Thái Âm hội về. Cần xét thêm vị trí và độ sáng của Thái Âm trước khi nhận xét toàn bộ tổ hợp.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 4.2.5',
  },
  'VM-CC-027': {
    claim: 'Thái Dương và Thiên Lương đồng cung Mệnh tại Mão. Mục Nhật Xuất Phù Tang xét Thái Dương tại Mão, cần xét các sao đi cùng trước khi luận danh chức.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 19.2.10',
  },
  'VM-CC-030': {
    claim: 'Cự Môn và Thái Dương đồng cung Mệnh tại Dần. Sách luận thuận về danh và tài, cần xét thêm sao đi cùng trước khi áp dụng.',
    source: 'Diễn giải theo Tân Biên II mục 4.2.10',
  },
  'VM-CC-037': {
    claim: 'Lộc Tồn và Hóa Lộc hội Tài Bạch, cung này không gặp Triệt. Điều kiện trên chưa xác nhận tổ hợp nhị hợp Minh Lộc Ám Lộc được sách mô tả.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 19.2.26',
  },
  'VM-CC-063': {
    claim: 'Thiên Phủ và Thiên Tướng hội Mệnh. Cần kiểm tra sao tọa thủ, độ sáng và sao chiếu về trước khi nhận cách Phủ Tướng Triều Viên.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 19.2.5',
  },
  'VM-CC-033': {
    claim: 'Cự Môn và Hóa Kỵ cùng ở Mệnh. Sách luận dè dặt về tổ hợp này và nêu ngoại lệ riêng tại Thìn cho tuổi Tân.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 4.2.10',
  },
  'VM-CC-048': {
    claim: 'Địa Không và Địa Kiếp cùng tọa Mệnh tại Tỵ hoặc Hợi. Cần xét thêm chính tinh và các sao hội hợp trước khi nhận xét về cách ứng xử.',
    source: 'Đối chiếu giới hạn · Tân Biên II phần luận Mệnh',
  },
  'VM-CC-028': {
    claim: 'Thái Âm miếu tọa Hợi ở Mệnh, không cùng Thiên Đồng và có Thái Dương hội về. Điều kiện này chưa cho biết độ sáng của Thái Dương hoặc khả năng đầu tư.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 19.2.11',
  },
  'VM-CC-073': { claim: qualifications['VM-CC-001']!, source: 'Đối chiếu giới hạn · Tân Biên II mục 17.1' },
  'VM-CC-075': {
    claim: 'Thất Sát, Phá Quân, Liêm Trinh và Tham Lang hội Mệnh. Muốn nhận xét về một giai đoạn, cần xét riêng các sao trong hạn đó.',
    source: 'Đối chiếu giới hạn · Tân Biên III mục 1, luận Mệnh và Hạn',
  },
  'VM-CC-081': {
    claim: 'Thiên Mã và sao Lộc hội quanh Mệnh. Mục 12.44 xét Lộc, Mã ở Tài Bạch, nên chỉ riêng dấu hiệu tại Mệnh chưa xác lập nguồn thu từ việc đi xa.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 12.44',
  },
  'VM-CC-090': {
    claim: 'Có yếu tố Lộc đi cùng ít nhất một yếu tố trở ngại. Mục 12.43 xét riêng Lộc gặp đủ Không và Kiếp ở Tài Bạch, nên điều kiện rộng này chưa đủ để luận hao tốn.',
    source: 'Đối chiếu giới hạn · Tân Biên II mục 12.43',
  },
};

const ZIWEI_SILOS = new Set(['nam-phai', 'toan-thu', 'bac-phai-phi-tinh']);

const CLINICAL_ORGAN_TERM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|dạ dày|gan thận|gan mật|tiểu đường|ung thư|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị|đường huyết|thận thủy|phòng bệnh sớm|phổi/i;

const nonTatAchClinicalNeutralizations: Record<string, { claim: string; advice: string }> = {
  'VM-TT-086': {
    claim: 'Thái Dương tọa cung Phụ Mẫu. Cách nhìn truyền thống xét độ sáng của sao cùng các sao hội hợp để mô tả sự gắn kết và nề nếp với song thân, không suy đoán về thể trạng hay sức khỏe cá nhân.',
    advice: 'Duy trì sự quan tâm, trò chuyện đều đặn và giữ nhịp sinh hoạt hài hòa trong gia đình.',
  },
  'VM-TT-122': {
    claim: 'Liêm Trinh tọa cung Phụ Mẫu phản ánh phong cách giao tiếp có chính kiến rõ nét trong gia đình; cần xét thêm các sao đi cùng khi đọc ngữ cảnh.',
    advice: 'Tránh tranh cãi tiểu tiết, duy trì đối thoại tôn trọng và giữ hòa khí bền vững với song thân.',
  },
  'VM-TT-158': {
    claim: 'Tham Lang tọa cung Phụ Mẫu phản ánh nhịp sinh hoạt gia đình năng động, cởi mở; cần đối chiếu thêm độ sáng và sao hội hợp.',
    advice: 'Duy trì sự quan tâm đều đặn và nhịp sinh hoạt ấm áp, cân bằng cùng gia đình.',
  },
  'VM-TT-203': {
    claim: 'Thất Sát tọa cung Quan Lộc gợi hướng công việc đòi hỏi bản lĩnh điều phối áp lực cao, kỹ thuật công nghiệp, kỷ luật vận hành và khả năng mở rộng thực địa.',
    advice: 'Kết hợp sự quyết đoán thực chiến với tư duy quản trị đội ngũ nhân văn để đi đường dài.',
  },
  'VM-TT-206': {
    claim: 'Thất Sát tọa cung Phụ Mẫu phản ánh tinh thần tự lập sớm và sự thẳng thắn giữa các thế hệ; cần xét thêm các sao hỗ trợ đi cùng.',
    advice: 'Giữ sự quan tâm ấm áp, lắng nghe kiên nhẫn và chia sẻ công việc thường nhật với song thân.',
  },
  'VM-TH40-004': {
    claim: 'Ghi nhận tổ hợp Thái Dương Hóa Kỵ trong tam phương Mệnh. Theo quy ước truyền thống, dấu hiệu này nhấn mạnh việc giữ nhịp nghỉ ngơi điều độ, minh bạch trách nhiệm và hòa khí với người thân nam giới; chỉ mang tính tham chiếu văn hóa.',
    advice: 'Giữ nhịp làm việc và nghỉ ngơi cân bằng, minh bạch giấy tờ tài chính và duy trì đối thoại ôn hòa với người thân.',
  },
  'VM-TH40-020': {
    claim: 'Ghi nhận tổ hợp Thiên Cơ Hóa Kỵ trong tam phương Mệnh. Theo quy ước truyền thống, dấu hiệu này lưu ý sự cẩn trọng trong hoạch định kế hoạch và tránh thay đổi hướng đi vội vàng.',
    advice: 'Rà soát kỹ giả định trước khi quyết định lớn, đơn giản hóa kế hoạch và giữ nhịp nghỉ ngơi đều đặn để giữ sự tỉnh táo.',
  },
  'VM-TH40-028': {
    claim: 'Ghi nhận tổ hợp Thiên Đồng Hóa Kỵ theo quy ước can Canh; một số học phái có dị biệt về bảng Tứ Hóa nên cần đối chiếu toàn cục trước khi nhận định về nhịp sinh hoạt và sự an nhàn.',
    advice: 'Giữ lịch sinh hoạt điều độ, cân bằng công việc với nghỉ ngơi và chủ động trao đổi rõ ràng khi có vướng mắc.',
  },
  'VM-ZZ60-011': {
    claim: 'Mệnh tọa Tử Vi – Thất Sát tại cung Tỵ: khi hội cát tinh gợi phong cách quyết đoán, thực chiến; khi gặp sát tinh dễ thiên về cứng rắn và chịu nhiều áp lực điều phối; cần đối chiếu toàn bộ tam phương.',
    advice: 'Kết hợp sự quyết liệt trong mục tiêu với phong thái khoan dung trong quản trị con người.',
  },
  'VM-ZZ60-014': {
    claim: 'Mệnh tọa Thiên Cơ tại cung Ngọ: khi hội cát tinh thiên về hoạch định và điều phối dự án; khi gặp sát tinh cần tránh quyết định vội vàng khi thiếu dữ liệu kiểm chứng.',
    advice: 'Dùng dữ liệu thực tế để khóa quyết định và duy trì nhịp nghỉ ngơi đều đặn nhằm giữ sự tập trung bền bỉ.',
  },
  'VM-ZZ60-025': {
    claim: 'Mệnh tọa Thái Dương tại cung Tý: khi hội cát tinh gợi phong cách trầm tĩnh, giàu trách nhiệm và tiến chậm chắc; khi gặp sát tinh dễ ôm đồm nhiều việc và hao tâm sức. Chỉ mang tính tham chiếu văn hóa về nhịp sống.',
    advice: 'Kiên trì bồi đắp nội lực trong giai đoạn đầu, giữ nhịp làm việc – nghỉ ngơi điều độ và tránh gánh vác thay người khác quá sức.',
  },
  'VM-ZZ60-033': {
    claim: 'Mệnh tọa Thái Dương tại cung Thìn: khi hội cát tinh gợi tầm nhìn rộng và sự chủ động trong công việc; khi gặp sát tinh dễ nôn nóng bỏ sót chi tiết vận hành. Chỉ mang tính tham chiếu văn hóa về nhịp sống.',
    advice: 'Kết hợp tầm nhìn lớn với quy trình kiểm soát chi tiết và nhịp sinh hoạt điều độ để thành quả phát triển bền vững.',
  },
  'VM-ZZ60-034': {
    claim: 'Mệnh tọa Thái Dương tại cung Tuất: khi hội cát tinh gợi mẫu người âm thầm bền bỉ, càng qua thử thách càng rõ năng lực; khi gặp sát tinh dễ cảm thấy nặng gánh trách nhiệm và quá tải công việc.',
    advice: 'Giữ nhịp sinh hoạt điều độ và học cách phân bổ, từ chối những gánh nặng không thuộc trách nhiệm của mình.',
  },
  'VM-ZZ60-036': {
    claim: 'Mệnh tọa Thái Dương tại cung Hợi: khi hội cát tinh gợi phong cách sâu sắc, hợp vai trò nghiên cứu hoặc hậu trường chiến lược; khi gặp sát tinh dễ suy nghĩ nhiều và cần phân bổ lại nhịp sinh hoạt.',
    advice: 'Ưu tiên môi trường làm việc minh bạch, duy trì nhịp nghỉ ngơi cân bằng và tránh tự tạo áp lực quá mức.',
  },
};

function describeNeutralTatAchPlacement(rule: VanmenhRuleIR): string {
  const inspect = (node: VanmenhRuleIR['when']): string | null => {
    if (node.op === 'palace_flies_sihua_to') {
      return `Ghi nhận tượng phi ${node.transform} từ cung ${node.fromPalace} tới cung ${node.toPalace}; chỉ mang ý nghĩa tham chiếu văn hóa về nhịp sinh hoạt và hồ sơ thực tế, không dùng để suy đoán tình trạng cơ thể.`;
    }
    if (node.op === 'sihua_in_palace') {
      return `Ghi nhận ${node.transform} tại cung ${node.palace}; chỉ mang ý nghĩa tham chiếu văn hóa về nhịp nghỉ ngơi và cân bằng sinh hoạt, không dùng để suy đoán tình trạng cơ thể.`;
    }
    if (
      node.op === 'star_in_palace' ||
      node.op === 'star_in_tam_phuong' ||
      node.op === 'star_brightness_in'
    ) {
      return `Ghi nhận sao ${node.star} trong nhóm yếu tố liên quan cung Tật Ách; chỉ mang ý nghĩa tham chiếu văn hóa về nhịp sinh hoạt và sự điều độ, không dùng để suy đoán tình trạng cơ thể.`;
    }
    if (node.op === 'and' || node.op === 'or') {
      for (const arg of node.args) {
        const found = inspect(arg);
        if (found) return found;
      }
    }
    return null;
  };
  return (
    inspect(rule.when) ??
    'Ghi nhận tổ hợp vị trí thuộc nhóm cung Tật Ách; chỉ mang ý nghĩa tham chiếu văn hóa về nhịp sinh hoạt và sự điều độ, không dùng để suy đoán tình trạng cơ thể.'
  );
}

// A match is evidence of a placement only. Contextual readings are composed
// from the chart in shared/palaceContext before presentation, never as votes.
function palaceEvidence(rule: VanmenhRuleIR, compiledSource: string): VanmenhRuleIR {
  if (/^VM-CR-/.test(rule.id) && rule.domain === 'tai') {
    return {
      ...rule,
      claimVi: 'Ứng dụng ghi nhận các yếu tố Tử Vi và Bát Tự cùng liên quan đến tài chính. Hãy đối chiếu với thu nhập, chi phí và nghĩa vụ thực tế.',
      actionableAdviceVi: 'Trước khi thay đổi kế hoạch tài chính, hãy kiểm tra số liệu và cân nhắc mức rủi ro phù hợp với hoàn cảnh của bạn.',
      polarity: 'TRUNG',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Tổng hợp Tử Vi và Bát Tự · Diễn giải của ứng dụng',
    };
  }
  const limit = additionalLimits[rule.id];
  if (limit) {
    const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
    return { ...base, claimVi: limit.claim, classicalSource: limit.source,
      polarity: 'TRUNG', classicalStatus: 'editorial_synthesis',
      actionableAdviceVi: 'Đối chiếu điều kiện tại từng cung trước khi áp dụng.' };
  }
  const claim = qualifications[rule.id];
  if (claim) {
    const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
    return { ...base, claimVi: claim, polarity: 'TRUNG', classicalStatus: 'editorial_synthesis',
      when: rule.id === 'VM-CC-020' ? { op:'and', args:[
        {op:'star_brightness_in',star:'Tham Lang',palace:'Mệnh',levels:['Miếu','Vượng']},
        {op:'star_in_palace',star:'Linh Tinh',palace:'Mệnh'},
      ] } : rule.when,
      classicalSource: rule.id === 'VM-CC-020' ? 'Diễn giải · Tân Biên II mục 4.2.9'
        : rule.id === 'VM-CC-019' ? 'Đối chiếu giới hạn · Tân Biên II mục 19.2.9'
          : rule.id === 'VM-CC-001' ? 'Đối chiếu giới hạn · Tân Biên II mục 17.1'
          : rule.id === 'VM-CC-009' ? 'Đối chiếu giới hạn · Tân Biên II mục 12.7 và 12.17'
          : rule.id === 'VM-CC-017' ? 'Đối chiếu giới hạn · Tân Biên II mục 20.11'
          : rule.id === 'VM-CC-018' ? 'Đối chiếu giới hạn · Tân Biên III mục 1, luận Mệnh và Hạn'
          : rule.id === 'VM-CC-050' ? 'Tổ hợp tổng hợp · Đối chiếu giới hạn với Tân Biên II mục 11.2.18 và 11.2.26'
          : rule.classicalSource,
      actionableAdviceVi:'Đối chiếu điều kiện tại từng cung trước khi áp dụng.' };
  }
  if (!/^VM-(CT|ST)-/.test(rule.id)) {
    const clinicalOverride = nonTatAchClinicalNeutralizations[rule.id];
    if (clinicalOverride) {
      const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
      return {
        ...base,
        claimVi: clinicalOverride.claim,
        actionableAdviceVi: clinicalOverride.advice,
        polarity: 'TRUNG',
        classicalStatus: 'editorial_synthesis',
        classicalSource: /\b11\.[12](?:\.\d+)?\b/.test(rule.classicalSource)
          ? TAT_ACH_CULTURAL_SOURCE
          : rule.classicalSource,
      };
    }
    if (rule.domain === 'tat_ach' && ZIWEI_SILOS.has(rule.silo)) {
      const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
      return {
        ...base,
        claimVi: describeNeutralTatAchPlacement(rule),
        actionableAdviceVi:
          'Giữ nhịp sinh hoạt điều độ, cân bằng giữa công việc và nghỉ ngơi, và đối chiếu theo thực tế đời sống thay vì suy đoán từ lá số.',
        polarity: 'TRUNG',
        classicalStatus: 'editorial_synthesis',
        classicalSource: TAT_ACH_CULTURAL_SOURCE,
      };
    }
    if (
      ZIWEI_SILOS.has(rule.silo) &&
      (CLINICAL_ORGAN_TERM_RE.test(rule.claimVi) ||
        CLINICAL_ORGAN_TERM_RE.test(rule.actionableAdviceVi ?? ''))
    ) {
      const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
      return {
        ...base,
        claimVi:
          'Ghi nhận tổ hợp vị trí sao trên lá số; chỉ mang ý nghĩa tham chiếu văn hóa về nhịp sinh hoạt và cách ứng xử, không dùng để suy đoán tình trạng cơ thể.',
        actionableAdviceVi:
          'Giữ nhịp sinh hoạt điều độ, cân bằng giữa công việc và nghỉ ngơi, và đối chiếu với điều kiện thực tế.',
        polarity: 'TRUNG',
        classicalStatus: 'editorial_synthesis',
        classicalSource: /\b11\.[12](?:\.\d+)?\b/.test(rule.classicalSource)
          ? TAT_ACH_CULTURAL_SOURCE
          : rule.classicalSource,
      };
    }
    if (rule.domain === 'tat_ach' && /\b11\.[12](?:\.\d+)?\b/.test(rule.classicalSource)) {
      return { ...rule, classicalSource: TAT_ACH_CULTURAL_SOURCE };
    }
    return rule;
  }
  const when = rule.when;
  const fact = when.op === 'and' ? when.args[0] : when;
  if (!fact || !('palace' in fact)) throw new Error('Missing palace for ' + rule.id);
  const palace = fact.palace;
  let placement: string;
  let stars: string[];
  if (fact.op === 'star_brightness_in') {
    stars = [fact.star];
    placement = fact.star + ' ở ' + palace + ' thuộc nhóm ' + fact.levels.join('/');
  } else if (fact.op === 'star_co_located') {
    stars = [...fact.stars];
    placement = stars.join(' và ') + ' đồng cung tại ' + palace;
  } else if (fact.op === 'vo_chinh_dieu' && when.op === 'and') {
    stars = [];
    placement = palace + ' không có chính tinh, ' + (when.args[1]?.op === 'not' ? 'không gặp' : 'gặp') + ' Tuần hoặc Triệt';
  } else throw new Error('Review predicate for ' + rule.id);
  const refs = stars.map(star => {
    const section = topics[palace]?.[star];
    if (!section) throw new Error('Missing section for ' + rule.id);
    return star + ' mục ' + section;
  });
  const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
  return { ...base, classicalStatus:'editorial_synthesis', polarity:'TRUNG',
    claimVi: placement + '.',
    // Keep a bounded, individually reviewed citation without resuming the
    // longer compiled reading or changing the placement used at runtime.
    classicalSource: compiledSource.startsWith('Đối chiếu ngữ cảnh · ') ? compiledSource
      : 'Đối chiếu vị trí · Tân Biên II · ' + (refs.join(', ') || 'mục 1.6, vô chính diệu'),
    actionableAdviceVi: palace === 'Nô Bộc' ? 'Xét cùng Mệnh theo mục 9.1 trước khi nhận định về cộng sự.'
      : 'Đối chiếu sao tại cung, hai cung tam hợp, đối cung và vị trí Tuần, Triệt.',
  };
}

// Use the same entry point for the server and for catalog/inventory exports.
export function effectivePalaceEvidence(compiled: VanmenhRuleIR): VanmenhRuleIR {
  return palaceEvidence(reviewTanBien(compiled), compiled.classicalSource);
}
