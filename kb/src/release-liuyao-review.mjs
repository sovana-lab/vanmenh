import { earlyLiuyaoReview } from './release-liuyao-early-review.mjs';

const tangSan = 'Tăng San Bốc Dịch (zh_liuyao_zeng_shan_bu_yi.md)';

const lateLiuyaoReview = {
  76: [`${tangSan} · dòng 437–449`, 'Hào lộ được chọn làm Dụng Thần hóa Tiến.', 'Sách phân biệt hào thuộc hỷ hay kỵ; không bảo đảm tăng trưởng hoặc kết quả thuận lợi.'],
  77: [`${tangSan} · dòng 437–449`, 'Hào lộ được chọn làm Dụng Thần hóa Thoái.', 'Sách phân biệt hào thuộc hỷ hay kỵ; không dự đoán sự việc đi xuống từ một dấu hiệu này.'],
  78: [`${tangSan} · dòng 785, 994, 1257, 5273–5275`, 'Hào Thế phát động và hào biến sinh lại hào Thế.', 'Các ví dụ còn xét những quan hệ khác. Điều kiện ở một hào không tương đương với đổi ngũ hành cả quẻ và không xác nhận hậu thuẫn ngoài đời.'],
  79: [`${tangSan} · dòng 1257, 5273–5277`, 'Hào Thế phát động và bị hào biến khắc lại.', 'Đây là quan hệ trong quẻ, không chứng minh người hỏi nóng vội hay gây ra hệ quả bất lợi.'],
  80: [`${tangSan} · dòng 1221, 1229`, 'Có hào động được xếp Hóa Mộ.', 'Đoạn sách xét vai trò, vượng suy và sinh trợ. Cờ hiện tại không xác định đó là hào được chọn hay thời điểm sự việc thông suốt.'],
  81: [`${tangSan} · dòng 1221`, 'Có hào động được xếp Hóa Tuyệt.', 'Sách phân biệt hào có lực hoặc được trợ; cờ hiện tại không xác định vai trò của hào hay dự đoán việc đang làm sẽ đứt gãy.'],
  82: [`${tangSan} · dòng 5250`, 'Có hào động bị Nhật Thần xung và không đạt tiêu chí có lực, nên máy xếp Động Tán.', 'Sách nói trường hợp hào yếu bị tán là hiếm và còn xét ngày sau. Phép phân loại của máy rộng hơn đoạn sách.'],
  83: [`${tangSan} · dòng 4942–4946`, 'Bản quẻ được xếp Lục Hợp.', 'Đoạn sách còn xét Dụng Thần và loại việc hỏi. Không suy ra đàm phán, hôn nhân hoặc hợp tác sẽ thuận lợi.'],
  84: [`${tangSan} · dòng 5126–5130`, 'Bản quẻ được xếp Lục Xung.', 'Sách xét việc hỏi và Dụng Thần; không xác nhận biến động thực tế hay kết quả sẽ tốt hoặc xấu.'],
  85: [`${tangSan} · dòng 4942–4946, 4972`, 'Quẻ biến được xếp Lục Hợp.', 'Cờ này không yêu cầu bản quẻ là Lục Xung. Không áp đoạn Xung hóa Hợp cho mọi quẻ biến Lục Hợp hoặc hứa đồng thuận.'],
  86: [`${tangSan} · dòng 5128–5130`, 'Quẻ biến được xếp Lục Xung.', 'Cờ này không yêu cầu bản quẻ là Lục Hợp. Cần xét Dụng Thần và việc hỏi, không suy ra bất đồng hay chia tách.'],
  87: [`${tangSan} · dòng 4942, 4972`, 'Bản quẻ Lục Xung biến thành quẻ Lục Hợp.', 'Đoạn riêng của sách ghi cách luận trước khó sau dễ. Đó là cách diễn giải theo sách, không phải bảo đảm vượt nguy hiểm hoặc thành công.'],
  88: [`${tangSan} · dòng 5128–5130`, 'Bản quẻ Lục Hợp biến thành quẻ Lục Xung.', 'Sách còn phân biệt Dụng Thần và việc hỏi. Cờ không xác nhận hợp đồng sẽ đổ vỡ hay người khác sẽ đổi ý.'],
  89: [`${tangSan} · dòng 5292, 5294, 5300`, 'Máy phát hiện Phản Ngâm trong nội quái hoặc ngoại quái.', 'Sách phân biệt trường hợp nội, ngoại và cả hai. Không khẳng định hai lượt đi lại hoặc số lần đổi kế hoạch.'],
  90: [`${tangSan} · dòng 5292, 5294, 5300`, 'Máy phát hiện Phục Ngâm trong nội quái hoặc ngoại quái.', 'Dấu hiệu trong quẻ không xác nhận trạng thái tâm lý hoặc tốc độ tiến triển thực tế.'],
  91: [`${tangSan} · dòng 5507, 5511, 5513`, 'Bản quẻ được xếp Du Hồn theo bảng ứng dụng.', 'Bản đang đối chiếu minh họa quẻ thứ bảy và yêu cầu xét Dụng Thần trước. Không dùng nhãn này để chọn chuyến đi, thị trường hay chỗ ở.'],
  92: [`${tangSan} · dòng 5509, 5513`, 'Bản quẻ được xếp Quy Hồn theo bảng ứng dụng.', 'Bản đang đối chiếu minh họa quẻ thứ tám và yêu cầu xét Dụng Thần trước. Không dùng nhãn này để quyết định hồi hương hoặc an cư.'],
};

export const releaseLiuyaoReview = { ...earlyLiuyaoReview, ...lateLiuyaoReview };

export function applyReleaseLiuyaoReview(rule) {
  const number = /^VM-LY-([0-9]{3})$/.exec(rule.id)?.[1];
  if (!number) return false;
  const reviewed = releaseLiuyaoReview[Number(number)];
  if (!reviewed) return false;
  const [source, observation, limit] = reviewed;
  rule.classicalSource = 'Đối chiếu một phần · ' + source;
  rule.classicalStatus = 'editorial_synthesis';
  rule.polarity = 'TRUNG';
  rule.claimVi = observation + ' ' + limit;
  rule.actionableAdviceVi = [36, 37, 41].includes(Number(number))
    ? 'Khi đối chiếu sách, chọn Dụng Thần theo việc hỏi rồi xem sinh trợ của các hào liên quan.'
    : 'Khi đối chiếu sách, xác định việc hỏi và các hào liên quan trước.';
  delete rule.hanziOriginal;
  delete rule.hanViet;
  delete rule.literalMeaningVi;
  delete rule.classicalQuoteVi;
  return true;
}
