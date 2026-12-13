// Source audit. A source reference alone is not proof of a literal quotation.
// Preserve contested historical variants for the inspector, never certify them as quotes.
export const disputedReview = {
  'VM-CC-091': 'Canh · Nam Phái đặt Khoa ở Thiên Đồng và Kỵ ở Thái Âm. Toàn Thư đảo hai vị trí. Dùng can năm sinh đã quy đổi.',
  'VM-CC-092': 'Nhâm · Nam Phái đặt Khoa ở Thiên Phủ, Toàn Thư ở Tả Phụ. Đọc riêng từng hệ theo can năm sinh.',
  'VM-TT-014': 'Toàn Thư, dòng 633 và 907. Có tên cách, nhưng câu phú chưa xác lập duy nhất cặp vị trí Tỵ và Dậu.',
  'VM-TT-028': 'Toàn Thư, dòng 628 và 921. Có tên cách, nhưng chưa đủ căn cứ để đồng nhất ám Lộc với Lộc Tồn đối cung.',
  'VM-TT-031': 'Toàn Thư, dòng 929. Có luận về Mã gặp Không Vong. Quy đổi thành Tuần hoặc Triệt tại Mệnh là giả định của ứng dụng.',
  'VM-TT-032': 'Toàn Thư, dòng 930. Nhật Nguyệt phản bối và Cự Ám cần xét đồng thời. Một trong hai sao hãm chưa đủ xác nhận.',
  'VM-TT-035': 'Toàn Thư, dòng 933. Cần xét Tứ Sát, Mệnh, Thân và thế hãm. Ngưỡng hai sao tại Mệnh là quy ước của ứng dụng.',
};

export function reviewSource(rule) {
  const dispute = disputedReview[rule.id];
  if (dispute) {
    if (rule.classicalStatus !== 'disputed') throw new Error('Review variant before changing ' + rule.id);
    rule.claimVi = dispute;
    rule.literalMeaningVi = dispute;
    rule.actionableAdviceVi = 'Chỉ dùng để đối chiếu cách luận. Không suy ra kết quả chắc chắn từ dấu hiệu này.';
    return;
  }
  if (rule.classicalStatus !== undefined) return;
  if (!rule.classicalSource?.trim() || !rule.claimVi?.trim() || !rule.when?.op)
    throw new Error('Missing source, statement or predicate for ' + rule.id);
  if (rule.hanziOriginal || rule.classicalQuoteVi)
    throw new Error('Quotation needs review for ' + rule.id);
  const family = rule.id.split('-')[1];
  const accepted = {
    CT: /Toàn Thư|Tân Biên|紫微斗數全書/,
    CC: /Toàn Thư|Tân Biên|Nghiệm Lý|紫微斗數全書/,
    CR: /Tổng Hợp Nghiệm Lý|紫微斗數全書|Toàn Thư/,
    LY: /Tăng San Bốc Dịch|Hoàng Kim Sách|Bốc Phệ Chính Tông/,
  };
  if (!accepted[family]?.test(rule.classicalSource)) throw new Error('Unreviewed attribution ' + rule.id);
  // These are authored Vietnamese interpretations, including composite rules.
  rule.classicalStatus = 'editorial_synthesis';
}
