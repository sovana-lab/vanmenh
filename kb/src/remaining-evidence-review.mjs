// Conservative rewrites for the unchanged claims listed in open-evidence-inventory.csv
// at the December 14 handoff. Source anchors describe partial evidence, not endorsement
// of the cross-system combinations or conclusions about a person's real life.
const ts = 'Tăng San Bốc Dịch';
const tt = 'Toàn Thư';
const nh = 'Uyên Hải Tử Bình';
const tb = 'Tân Biên';
const ct = 'Cùng Thông Bảo Giám';

const review = {
  'CC-010': [`${tb} PDF 02 trang 7, 38; PDF 03 trang 11; PDF 06 trang 11`, 'Vũ Khúc và Thiên Tướng cùng ở Mệnh tại Dần hoặc Thân.', 'Đoạn về Vũ Khúc còn xét Lộc–Mã hoặc Lộc–Quyền. Vị trí này không xác định nghề nghiệp.'],
  'CR-004': [`${tt} dòng 3199–3200; ${nh} dòng 110–114`, 'Điền Trạch có ít nhất một trong Thái Âm và Thiên Phủ ở thế miếu hoặc vượng. Bát Tự có ngày Mậu hoặc Kỷ và được xếp Thân Vượng.', 'Hai sách xét riêng; không suy ra khả năng tích lũy hay nên giữ đất.'],
  'CR-009': [`${tt} dòng 3205; ${nh} dòng 110–112`, 'Phá Quân ở Điền Trạch, đồng thời tháng Bát Tự thuộc Hợi, Tý hoặc Sửu.', 'Sách xét thêm vị trí và sao đi cùng; hai dấu hiệu không cho biết nguy cơ ẩm, ngập hay hướng nhà.'],
  'CR-012': [`${tt} dòng 3194; ${ct} dòng 287–289, 1237`, 'Thái Dương miếu hoặc vượng ở Điền Trạch, đồng thời tháng Bát Tự thuộc Hợi, Tý hoặc Sửu.', 'Cách xét mùa đông thay đổi theo can ngày. Không suy ra hướng, độ sáng hay tác động của nhà lên vận mệnh.'],
  'CR-013': [`${tt} dòng 3157–3158; ${nh} dòng 110–114`, 'Quan Lộc có Thất Sát hoặc Phá Quân ở thế miếu hay vượng; Bát Tự được xếp Thân Vượng.', 'Hai sách xét riêng; không xác định khả năng cải tổ hay nghề phù hợp.'],
  'CR-014': [`${tt} dòng 3148, 3157–3158; ${nh} dòng 110–114`, 'Quan Lộc có ít nhất một trong Thất Sát, Phá Quân và Liêm Trinh; Bát Tự được xếp Thân Nhược.', 'Nhãn Thân Nhược không nói lên thể lực hay khả năng chịu áp lực.'],
  'CR-015': [`${tt} mục Mệnh từ dòng 2193; ${nh} dòng 494–501`, 'Tử Vi miếu hoặc vượng ở Mệnh, đồng thời Bát Tự có Chính Quan.', 'Sách luận Chính Quan còn xét nguyệt lệnh và các điều kiện khác; không suy ra năng lực lãnh đạo.'],
  'CR-016': [`${tt} dòng 3143, 3156; ${nh} dòng 888–890`, 'Quan Lộc có Thiên Cơ hoặc Thiên Lương miếu hay vượng; Bát Tự có Chính Ấn hoặc Thiên Ấn.', 'Quy tắc không đòi hỏi Cơ và Lương cùng hiện diện, và không xác định khả năng làm cố vấn.'],
  'CR-017': [`${tt} dòng 305–306, 627; ${nh} dòng 888–890`, 'Có Hóa Khoa ở Quan Lộc và Chính Ấn trong Bát Tự.', 'Hai yếu tố không xác định học vị hay danh tiếng của một người.'],
  'CR-018': [`${tt} dòng 305–306, 627; ${nh} dòng 110–114`, 'Có Hóa Quyền ở Quan Lộc và Bát Tự được xếp Thân Vượng.', 'Không suy ra quyền hạn thực tế hay kỹ năng điều hành từ hai yếu tố này.'],
  'CR-019': [`${tt} dòng 634; ${tb} dòng 14425; ${nh} dòng 110–114`, 'Lá số khớp điều kiện Phủ Tướng của ứng dụng; Bát Tự được xếp Thân Vượng hoặc cân bằng.', 'Đoạn về cách cục còn xét vị trí và độ sáng. Không suy ra thành quả trên một khoảng thời gian nhất định.'],
  'CR-020': [`${tt} dòng 635; ${nh} dòng 392–401, 888–890`, 'Lá số khớp mẫu Cơ Nguyệt Đồng Lương của ứng dụng; Bát Tự có Chính Ấn hoặc Thực Thần.', 'Hai nhánh là điều kiện thay thế, không xác nhận một nghề hay kết quả nghề nghiệp.'],
  'CR-021': [`${tt} mục Quan Lộc từ dòng 3140; ${nh} dòng 270–277`, 'Có Hóa Kỵ ở Quan Lộc và Thương Quan trong Bát Tự.', 'Quy tắc không kiểm tra Chính Quan, nên không xác nhận Thương Quan Kiến Quan hay dự báo xung đột nơi làm việc.'],
  'CR-022': [`${tt} mục Mệnh từ dòng 2193; ${nh} dòng 110–114`, 'Thái Dương miếu hoặc vượng ở Mệnh, đồng thời can ngày Bát Tự là Bính hoặc Đinh.', 'Sự tương ứng về hành không xác định tính cách hay khả năng lãnh đạo.'],
  'CR-023': [`${tt} mục Mệnh từ dòng 2193; ${nh} dòng 494–501`, 'Thiên Tướng miếu hoặc vượng ở Mệnh, đồng thời Bát Tự có Chính Quan.', 'Quy tắc không kiểm tra Ấn trong Bát Tự, nên không xác nhận Quan Ấn tương tùy hay một chức vụ cụ thể.'],
  'CR-024': [`${tt} mục an Triệt từ dòng 1786; ${nh} dòng 110–114`, 'Cung Mệnh có Triệt Lộ, đồng thời Bát Tự được xếp Thân Vượng.', 'Phép an vị trí không cho biết tuổi gặp trở ngại hay thời điểm thành công.'],
  'CR-034': [`${tt} mục Mệnh từ dòng 2193; ${nh} dòng 110–114`, 'Thiên Đồng miếu hoặc vượng ở Mệnh, đồng thời can ngày là Nhâm hoặc Quý.', 'Hai dấu hiệu không xác định trí tuệ hay khả năng thích nghi.'],
  'CR-035': [`${tt} mục Mệnh từ dòng 2193; ${nh} dòng 110–114`, 'Vũ Khúc miếu hoặc vượng ở Mệnh, đồng thời can ngày là Canh hoặc Tân.', 'Sự tương ứng biểu tượng không xác định phong cách quản trị hay nhu cầu bổ sung hành Thủy.'],
  'CR-036': [`${tt} mục Mệnh từ dòng 2193; ${nh} dòng 110–114`, 'Thiên Cơ miếu hoặc vượng ở Mệnh, đồng thời can ngày là Giáp hoặc Ất.', 'Hai dấu hiệu không xác định khả năng sáng tạo hoặc nghề phù hợp.'],
  'CR-037': [`${tt} dòng 2970, 2975–2976; ${nh} dòng 110–114`, 'Phu Thê có ít nhất một trong Thái Âm, Thái Dương và Thiên Phủ ở thế miếu hoặc vượng; Bát Tự được xếp cân bằng.', 'Điều này không xác định kết quả hôn nhân hay cách hai người cư xử với nhau.'],
  'CR-038': [`${tt} dòng 2972, 2981–2982; ${nh} dòng 270–277`, 'Phu Thê có ít nhất một trong Thất Sát, Phá Quân và Vũ Khúc; Bát Tự có Thương Quan.', 'Một lá số không xác định tính cách của cả hai người hay cách họ giải quyết bất đồng.'],
  'CR-039': [`${tt} dòng 2910–2912, 2975–2976; ${nh} dòng 110–114`, 'Có Hóa Kỵ ở Phu Thê và Bát Tự được xếp Thân Nhược.', 'Cần phân biệt sao mang Hóa Kỵ. Không suy ra kiểu gắn bó hoặc nhu cầu cảm xúc của một người.'],
  'CR-040': [`${tt} dòng 2849, 3089–3090; ${nh} dòng 110–114`, 'Thiên Di có Thiên Mã hoặc Thái Dương miếu hay vượng; Bát Tự được xếp Thân Vượng.', 'Điều kiện độ sáng chỉ áp dụng cho Thái Dương, và tổ hợp không xác định nơi nên lập nghiệp.'],
  'CR-041': [`${tt} dòng 2909–2912, 3089–3090; ${nh} dòng 110–114`, 'Có Hóa Kỵ ở Thiên Di và Bát Tự được xếp Thân Nhược.', 'Tổ hợp không chứng minh làm việc gần nhà hay từ xa sẽ thuận lợi hơn.'],
  'CR-042': [`${tt} dòng 3089–3090; ${nh} dòng 392–401`, 'Thiên Cơ miếu, vượng hoặc đắc ở Thiên Di; Bát Tự có Thực Thần.', 'Đoạn về Thực Thần có điều kiện riêng; không bảo đảm kết quả giao lưu hay hợp tác.'],
  'CR-044': [`${tt} dòng 627; ${nh} dòng 110–114`, 'Lá số khớp mẫu Tam Kỳ Gia Hội của ứng dụng và Bát Tự được xếp Thân Vượng.', 'Đoạn cổ xét Khoa, Quyền, Lộc theo vị trí. Chưa có căn cứ cộng gộp với Thân Vượng để dự đoán thành tựu.'],
  'CR-045': [`${tt} dòng 3227; ${nh} dòng 890`, 'Thái Âm miếu hoặc vượng ở Phúc Đức, đồng thời Bát Tự có Chính Ấn.', 'Liên hệ cổ với vai trò người mẹ không xác định tình cảm hoặc hỗ trợ thực tế của gia đình.'],
  'CR-046': [`${tt} dòng 3159; ${nh} dòng 392–401`, 'Văn Xương hội Quan Lộc theo tam phương, đồng thời Bát Tự có Thực Thần.', 'Quy tắc không đòi Văn Xương tọa cung; hai dấu hiệu không xác định khả năng viết hay giảng dạy.'],
  'CR-047': [`${tt} dòng 3104, 3161; ${nh} dòng 112, 890`, 'Tả Phụ hội Mệnh theo tam phương; Bát Tự có Tỷ Kiên và được xếp Thân Nhược.', 'Quy tắc không xác định người khác sẽ hỗ trợ thế nào, hay mức độ tin cậy của cộng sự.'],
  'CR-048': [`${tt} dòng 395, 3148; ${ct} dòng 549–554`, 'Liêm Trinh miếu hoặc vượng ở Quan Lộc và tháng Bát Tự thuộc Hợi, Tý hoặc Sửu.', 'Hành của sao Tử Vi không thay thế bước xét can ngày và điều hậu trong Bát Tự.'],
  // Adjacent Tật Ách rows use the same two independent traditions.
  'CR-109': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Trong Tật Ách có ít nhất một trong Tử Vi, Thiên Phủ, Thiên Lương, Thiên Đồng và Thiên Tướng ở thế miếu, vượng hoặc đắc; Bát Tự được xếp Thân Vượng.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-110': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Trong Tật Ách có ít nhất một trong Tử Vi, Thiên Phủ, Thiên Lương, Thiên Đồng và Thiên Tướng ở thế miếu, vượng hoặc đắc; Bát Tự được xếp Thân Nhược.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-111': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Trong Tật Ách có ít nhất một trong Thiên Cơ, Thái Dương, Liêm Trinh, Thất Sát và Phá Quân ở thế hãm; Bát Tự được xếp Thân Nhược.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-112': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Trong Tật Ách có ít nhất một trong Thiên Cơ, Thái Dương, Liêm Trinh, Thất Sát và Phá Quân ở thế hãm; Bát Tự được xếp Thân Vượng.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-113': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Tật Ách không có chính tinh, còn Bát Tự được xếp Thân Vượng hoặc cân bằng.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-114': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Tật Ách không có chính tinh, còn Bát Tự được xếp Thân Nhược.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-115': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Có Hóa Lộc hoặc Hóa Khoa tại Tật Ách, và Bát Tự có Chính Ấn.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-116': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Có Hóa Kỵ tại Tật Ách, và Bát Tự có Thiên Ấn.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-117': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Có ít nhất một trong Tả Phụ, Hữu Bật, Văn Xương và Văn Khúc hội Tật Ách theo tam phương, và Bát Tự có Chính Ấn.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-118': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Có Tuần hoặc Triệt tại Tật Ách, và tháng Bát Tự thuộc nhóm xuân hoặc hạ trong quy tắc.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-119': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Có Tuần hoặc Triệt tại Tật Ách, và tháng Bát Tự thuộc nhóm thu hoặc đông trong quy tắc.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-120': [`${tt} từ dòng 3060; ${nh} dòng 110–114`, 'Có Lộc Tồn hoặc Thiên Mã hội Tật Ách theo tam phương; can ngày là Giáp, Bính, Mậu, Canh hoặc Nhâm.', 'Đây là hai nhận xét theo hai hệ, không xác định sức khỏe, triệu chứng, sức đề kháng hay mốc tuổi.'],
  'CR-157': [`${tt} dòng 3192–3205; ${nh} dòng 110`, 'Điền Trạch có ít nhất một trong Thiên Phủ, Thái Âm, Tử Vi, Vũ Khúc và Thiên Lương ở thế miếu, vượng hoặc đắc; Bát Tự được xếp Thân Vượng.', 'Đoạn Tử Vi còn xét riêng sao và vị trí, không xác định khả năng mua hoặc giữ nhà.'],
  'CR-158': [`${tt} dòng 3192–3205; ${nh} dòng 110`, 'Điền Trạch có ít nhất một trong Thiên Phủ, Thái Âm, Tử Vi, Vũ Khúc và Thiên Lương ở thế miếu, vượng hoặc đắc; Bát Tự được xếp Thân Nhược.', 'Hai dấu hiệu không cho biết khả năng vay hoặc mức độ hỗ trợ của người khác.'],
  'CR-159': [`${tt} dòng 3192–3205; ${nh} dòng 110`, 'Điền Trạch có ít nhất một trong Thiên Cơ, Cự Môn, Phá Quân, Thất Sát và Liêm Trinh ở thế hãm; Bát Tự được xếp Thân Nhược.', 'Không thể suy ra mệt mỏi, vướng mắc nhà ở hay tổn thất tài sản từ hai dấu hiệu.'],
  'CR-160': [`${tt} dòng 3192–3205; ${nh} dòng 110`, 'Điền Trạch có ít nhất một trong Thiên Cơ, Cự Môn, Phá Quân, Thất Sát và Liêm Trinh ở thế hãm; Bát Tự được xếp Thân Vượng.', 'Tổ hợp không chứng minh trở ngại ban đầu hay khả năng tích lũy về sau.'],
  'CR-161': [`${tt} dòng 967, 970, 3190; ${nh} dòng 112`, 'Điền Trạch không có chính tinh; Bát Tự được xếp Thân Vượng hoặc cân bằng.', 'Quy tắc không xét sao ở đối cung hoặc khả năng mượn lực, và không dự báo tài sản.'],
  'CR-162': [`${tt} dòng 967, 970, 3190; ${nh} dòng 112`, 'Điền Trạch không có chính tinh; Bát Tự được xếp Thân Nhược.', 'Chưa có cơ sở suy ra tác động của ngoại cảnh lên nơi ở hoặc tài sản.'],
  'CR-163': [`${tt} dòng 3200; ${nh} dòng 421`, 'Có Hóa Lộc hoặc Hóa Khoa ở Điền Trạch, và Bát Tự có Chính Tài.', 'Sách có các tổ hợp sao cụ thể. Điều kiện không xác nhận vốn hoặc nguồn lực để mua nhà.'],
  'CR-164': [`${tt} dòng 3200; ${nh} dòng 112`, 'Có Hóa Kỵ ở Điền Trạch, và Bát Tự có Kiếp Tài.', 'Quy tắc không xác định sao mang Hóa Kỵ và không dự báo va chạm hoặc tổn thất nhà đất.'],
  'CR-165': [`${tt} dòng 3206–3208; ${nh} dòng 421`, 'Ít nhất một trong Tả Phụ, Hữu Bật, Văn Xương và Văn Khúc hội Điền Trạch theo tam phương, và Bát Tự có Chính Tài.', 'Không cần đủ cả bốn sao để khớp quy tắc; không suy ra người hỗ trợ việc mua nhà.'],
  'CR-166': [`${tt} dòng 1786–1793, 3190; ${nh} dòng 112`, 'Có Tuần hoặc Triệt ở Điền Trạch và tháng Bát Tự thuộc nhóm xuân hoặc hạ trong quy tắc.', 'Không dùng dấu hiệu an sao hay nhóm tháng để đặt mốc tuổi mua nhà.'],
  'CR-167': [`${tt} dòng 1786–1793, 3190; ${nh} dòng 112`, 'Có Tuần hoặc Triệt ở Điền Trạch và tháng Bát Tự thuộc nhóm thu hoặc đông trong quy tắc.', 'Chỉ nhóm tháng không xác lập điều hậu hay chiến lược giữ tài sản.'],
  'CR-168': [`${tt} dòng 2849, 3209; ${nh} dòng 112`, 'Có Lộc Tồn hoặc Thiên Mã hội Điền Trạch theo tam phương; can ngày là Giáp, Bính, Mậu, Canh hoặc Nhâm.', 'Quy tắc không bắt buộc đủ cả Lộc và Mã, và không dự báo khả năng tích lũy.'],
  'LY-001': [`${ts} dòng 4675, 4687`, 'Quẻ không có hào động.', 'Hào tĩnh vẫn có thể được xét sinh khắc; cần chọn hào liên quan đến việc hỏi, không chỉ xét Thế.'],
  'LY-002': [`${ts} dòng 255, 5957; Hoàng Kim Sách, Tổng Đoạn Thiên Kim Phú`, 'Quẻ có ít nhất một hào động.', 'Hào biến là một phần của cách luận; cần xét hào liên quan và toàn quẻ, không dùng riêng cờ này để kết luận.'],
  'LY-007': ['Bốc Phệ Chính Tông quyển 1, Thế Ứng Sinh Khắc Không Vong Động Tĩnh Quyết', 'Hào Thế và hào Ứng cùng hành.', 'Đồng hành không đồng nghĩa ngang sức, chung ý định hay hòa hợp. Các đoạn sách còn xét việc hỏi và các hào khác.'],
  'LY-008': [`${ts} dòng 4733–4745`, 'Theo phân loại theo tháng của ứng dụng, hào Thế thuộc nhóm vượng hoặc tướng.', 'Đây không phải thước đo năng lực hay dấu hiệu để quyết định việc trọng yếu.'],
  'LY-009': [`${ts} dòng 915, 1004, 4733–4745`, 'Theo phân loại theo tháng của ứng dụng, hào Thế không thuộc nhóm vượng hoặc tướng.', 'Sách còn xét sinh trợ và các trạng thái khác nhau; cờ này không đo sức lực, vốn hay thời điểm hành động.'],
  'LY-013': [`${ts} dòng 251–255, 3811`, 'Hào Ứng gặp Nguyệt Phá.', 'Trong mục xuất hành, Ứng có thể chỉ nơi đến; cờ này không chứng minh địa điểm hoặc tổ chức đang xáo trộn.'],
  'LY-014': [`${ts} dòng 2833; Hoàng Kim Sách, Tổng Đoạn Thiên Kim Phú`, 'Hào Thế phát động.', 'Cách luận phụ thuộc câu hỏi và hào biến, không cho biết người hỏi có chủ động đổi kế hoạch hay không.'],
  'LY-015': ['Hoàng Kim Sách, Tổng Đoạn Thiên Kim Phú; Bốc Phệ Chính Tông, Từ Tụng', 'Hào Ứng phát động.', 'Ứng được hiểu theo việc hỏi; cờ này không cho biết thị trường hay đối tác đã đổi điều khoản.'],
  'LY-018': [`${ts} dòng 785, 994, 1257`, 'Có hào biến sinh lại hào động tương ứng.', 'Cờ không xác định hào đó có phải hào cần xét. Không suy ra nguồn vốn, dòng tiền hay kết quả đầu tư.'],
  'LY-019': [`${ts} dòng 785, 994, 1257`, 'Có hào biến khắc lại hào động tương ứng.', 'Cờ không xác định hào đó có phải hào cần xét và không chứng minh một người tự gây trở ngại.'],
  'LY-020': [`${ts} dòng 953, 3460–3464`, 'Hào Thế được xếp vượng hoặc tướng theo tháng, và Ứng sinh Thế.', 'Trong mục buôn bán sách còn xét Tài và Phúc. Không suy ra đối tác ủng hộ hay đã đến lúc ký kết.'],
  'LY-021': [`${ts} dòng 915, 1004, 3460–3464`, 'Hào Thế không thuộc nhóm vượng hoặc tướng theo tháng, và Ứng khắc Thế.', 'Sách còn xét sinh trợ và các hào liên quan. Không suy ra tổn thất hay nên tránh một giao dịch.'],
  'LY-025': [`${ts} dòng 915, 1004, 3460–3464; Bốc Phệ Chính Tông, Cầu Tài`, 'Hào Thế không thuộc nhóm vượng hoặc tướng theo tháng, và Thế sinh Ứng.', 'Chưa đủ điều kiện để kết luận hao vốn hay đưa ra chỉ dẫn thanh toán.'],
  'LY-029': [`${ts} dòng 4675, 4687; Bốc Phệ Chính Tông quyển 1, Lục Hào An Tĩnh Quyết`, 'Quẻ không có hào động; Thế thuộc nhóm vượng hoặc tướng theo tháng và cùng hành với Ứng.', 'Các điều kiện đó không xác định gia đình, công việc hay quan hệ hiện tại có ổn định không.'],
  'LY-031': [`${ts} dòng 3811, 3817`, 'Hào Thế động và thuộc nhóm vượng hoặc tướng theo tháng.', 'Mục xuất hành còn xét hào biến và trường hợp bị hợp giữ. Không dùng hai cờ để xác định chuyến đi sẽ thuận.'],
  // Same runtime triggers as LY-018/019. The prior anchor was for whole hexagrams.
  'LY-044': [`${ts} dòng 785, 994, 1257; đối chiếu phạm vi ở 5273–5275`, 'Có hào biến sinh lại hào động tương ứng.', 'Cờ xét một hào, không phải phép luận cả quẻ biến, và không bảo đảm có hậu thuẫn.'],
  'LY-045': [`${ts} dòng 785, 994, 1257; đối chiếu phạm vi ở 5273–5275`, 'Có hào biến khắc lại hào động tương ứng.', 'Cờ xét một hào, không phải phép luận cả quẻ biến, và không xác định kết quả về sau.'],
  'LY-062': [`${ts} dòng 915, 1004, 3460–3464`, 'Thế không thuộc nhóm vượng hoặc tướng theo tháng, và Ứng khắc Thế.', 'Hai cờ không xác nhận Ứng là Kỵ Thần của việc hỏi và không dự đoán thiệt hại.'],
  'LY-032': [`${ts} dòng 437, 675`, 'Thế không thuộc nhóm vượng hoặc tướng theo tháng, đồng thời có hào động hóa Thoái.', 'Hai cờ không cho biết hào hóa Thoái có phải Thế hay có lợi cho việc hỏi. Chúng không căn cứ cho quyết định bán tài sản.'],
};

export const remainingEvidenceReviewIds = Object.keys(review).map(key => 'VM-' + key);

export function applyRemainingEvidenceReview(rule) {
  if (!rule.id.startsWith('VM-')) return;
  const reviewed = review[rule.id.slice(3)];
  if (!reviewed) return;
  const [source, observation, limit] = reviewed;
  rule.classicalSource = 'Đối chiếu một phần · ' + source;
  rule.classicalStatus = 'editorial_synthesis';
  rule.polarity = 'TRUNG';
  rule.claimVi = observation + ' ' + limit;
  rule.actionableAdviceVi = rule.id.startsWith('VM-LY-')
    ? 'Khi đối chiếu sách, xác định việc hỏi và các hào liên quan trước.'
    : rule.domain === 'tat_ach'
      ? 'Không dùng lá số để đánh giá tình trạng sức khỏe.'
      : rule.domain === 'dien'
        ? 'Không dùng lá số để quyết định mua, bán hay giữ nhà đất.'
        : 'Đối chiếu từng yếu tố riêng trong đúng hệ và ưu tiên dữ kiện thực tế.';

  delete rule.hanziOriginal;
  delete rule.hanViet;
  delete rule.literalMeaningVi;
  delete rule.classicalQuoteVi;
  return true;
}
