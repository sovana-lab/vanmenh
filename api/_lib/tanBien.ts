import type { ConditionAST, VanmenhRuleIR } from '@vanmenh/kb';

// References point to the 1956 edition. The grades below concern attribution,
// not the probability of an event. A matching pattern never verifies modern advice.
export const tanBienIndex = {
  TB01: ['Lập thành', 'I, tr. 4–30'],
  TB02: ['Âm dương, Mệnh và Cục', 'II, 1.1–1.5'],
  TB03: ['Chính tinh', 'II, 1.6 và 3'],
  TB04: ['Phụ tinh và sát tinh', 'II, 1.10–1.11 và 3'],
  TB05: ['Độ sáng theo vị trí', 'II, 1.9'],
  TB06: ['Tuần và Triệt', 'I, 8.37'],
  TB07: ['Đối cung và hội hợp', 'II, 1.6, tr. 31–32'],
  TB08: ['Mệnh và Thân', 'II, 1.7 và 4, tr. 52–55'],
  TB09: ['Mệnh vô chính diệu', 'II, 1.6, tr. 31–32'],
  TB10: ['Mười hai cung', 'II, 4–15'],
  TB11: ['Cách cục', 'II, 19, tr. 229–231'],
  TB12: ['Đại hạn', 'I, 10.1–10.2 và III, 1'],
  TB13: ['Lưu niên tiểu hạn', 'I, 10.3 và III, 1'],
  TB14: ['Lưu nguyệt hạn', 'I, 10.4'],
} as const;

const bright = (star: string): ConditionAST => ({
  op: 'star_brightness_in', star, palace: 'Mệnh', levels: ['Miếu', 'Vượng', 'Đắc'],
});
const meets = (star: string): ConditionAST => ({ op: 'star_in_tam_phuong', palace: 'Mệnh', star });
const all = (...args: ConditionAST[]): ConditionAST => ({ op: 'and', args });

function projectsFromAnotherPalace(star: string, palace: string): ConditionAST {
  return all(
    { op: 'star_in_tam_phuong', star, palace },
    { op: 'not', arg: { op: 'star_in_palace', star, palace } },
  );
}

function alternatingPlacement(first: string, second: string): ConditionAST {
  return { op: 'or', args: ['Mệnh', 'Quan Lộc'].flatMap(palace =>
    ([[first, second], [second, first]] as const).map(([resident, projecting]) =>
      all({ op: 'star_in_palace', palace, star: resident },
        projectsFromAnotherPalace(projecting, palace))),
  ) };
}

function courtCombination(resident: string, projecting: string[], companions: string[] = []): ConditionAST {
  return { op: 'or', args: ['Mệnh', 'Quan Lộc'].map(palace =>
    all(
      { op: 'star_brightness_in', star: resident, palace, levels: ['Miếu', 'Vượng', 'Đắc'] },
      ...projecting.map(star => projectsFromAnotherPalace(star, palace)),
      ...companions.map((star): ConditionAST => ({ op: 'star_in_tam_phuong', star, palace })),
    )) };
}

const topicSections: Record<string, string> = {
  'VM-CT-049': '4.2.3',
  'VM-CT-050': '4.2.3',
  'VM-CT-051': '8.3',
  'VM-CT-052': '8.3',
  'VM-CT-053': '12.3',
  'VM-CT-054': '12.3',
  'VM-CT-055': '14.3',
  'VM-CT-056': '14.3',
  'VM-CT-057': '7.3',
  'VM-CT-058': '6.1.3',
  'VM-CT-059': '10.3',
  'VM-CT-060': '11.2.2',
  'VM-CT-133': '4.2.12',
  'VM-CT-134': '4.2.12',
  'VM-CT-135': '8.12',
  'VM-CT-136': '8.12',
  'VM-CT-137': '12.12',
  'VM-CT-138': '12.12',
  'VM-CT-139': '14.12',
  'VM-CT-140': '14.12',
  'VM-CT-141': '7.11',
  'VM-CT-142': '6.1.12',
  'VM-CT-143': '10.12',
  'VM-CT-144': '11.2.10',
};

export function reviewTanBien(rule: VanmenhRuleIR): VanmenhRuleIR {
  if (rule.silo === 'nam-phai' && (rule.id === 'VM-CC-003' || rule.id === 'VM-CC-006')) {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const palace = 'Mệnh';
    const hasAssistants = rule.id === 'VM-CC-003';
    const resident = (star: string): ConditionAST => ({ op: 'star_in_palace', palace, star });
    return {
      ...base,
      when: hasAssistants
        ? all(resident('Tử Vi'), resident('Tả Phụ'), resident('Hữu Bật'))
        : all(resident('Tử Vi'), meets('Địa Không'), meets('Địa Kiếp')),
      claimVi: hasAssistants
        ? 'Tử Vi, Tả Phụ và Hữu Bật cùng tọa Mệnh. Sách luận thuận về quyền hạn và sự hưởng ứng của người khác.'
        : 'Tử Vi tọa Mệnh gặp cả Địa Không và Địa Kiếp hội hợp. Sách lưu ý công danh có thể gặp trở ngại.',
      actionableAdviceVi: 'Hãy đối chiếu với mức hỗ trợ và những trở ngại thực tế trong công việc.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 4.2.1',
    };
  }
  if (rule.silo === 'nam-phai' && (rule.id === 'VM-CC-005' || rule.id === 'VM-CC-041')) {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const isLiterary = rule.id === 'VM-CC-041';
    return {
      ...base,
      when: isLiterary
        ? alternatingPlacement('Văn Xương', 'Văn Khúc')
        : alternatingPlacement('Thiên Khôi', 'Thiên Việt'),
      claimVi: isLiterary
        ? 'Văn Xương hoặc Văn Khúc tọa Mệnh hay Quan Lộc, sao còn lại chiếu về. Sách gọi tổ hợp này là Văn Tinh Ám Củng và xếp vào nhóm thuận về danh chức.'
        : 'Thiên Khôi hoặc Thiên Việt tọa Mệnh hay Quan Lộc, sao còn lại chiếu về. Sách gọi tổ hợp này là Tọa Quý Hướng Quý và xếp vào nhóm thuận về danh chức.',
      actionableAdviceVi: 'Hãy đối chiếu các cơ hội được ghi nhận với việc bạn đã làm và sự hỗ trợ thực tế.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục ' + (isLiterary ? '19.2.22' : '19.2.21'),
    };
  }
  if (['VM-CC-011','VM-CC-074'].includes(rule.id) && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
    return {
      ...base,
      claimVi: 'Thiên Cơ, Thái Âm, Thiên Đồng và Thiên Lương hội Mệnh. Sách liên hệ tổ hợp này với công việc công chức.',
      actionableAdviceVi: 'Nếu quan tâm công việc trong cơ quan, hãy so sánh nhiệm vụ, môi trường và yêu cầu tuyển dụng với kinh nghiệm của mình.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 4.2.6',
    };
  }
  if (rule.id === 'VM-CC-029' && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const brightInTrine = (star: string): ConditionAST => ({
      op: 'or',
      args: ['Quan Lộc', 'Tài Bạch'].map(palace => ({
        op: 'star_brightness_in', palace, star, levels: ['Miếu', 'Vượng', 'Đắc'],
      })),
    });
    return {
      ...base,
      when: all({ op: 'vo_chinh_dieu', palace: 'Mệnh', value: true },
        brightInTrine('Thái Dương'), brightInTrine('Thái Âm')),
      claimVi: 'Mệnh vô chính diệu được Thái Dương và Thái Âm cùng sáng chiếu từ tam hợp. Sách liên hệ tổ hợp này với khả năng học nhanh và biết suy xét.',
      actionableAdviceVi: 'Bạn có thể tự đối chiếu qua cách mình nắm ý chính và áp dụng vào tình huống mới.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 4.2.5',
    };
  }
  if (['VM-CC-032','VM-CC-088'].includes(rule.id) && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    return {
      ...base,
      when: all(
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 6] },
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Cự Môn' },
        ...['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'].map(meets),
      ),
      claimVi: 'Cự Môn tọa Mệnh tại Tý hoặc Ngọ và gặp đủ Khoa, Quyền, Lộc hội hợp. Sách liên hệ tổ hợp này với học vấn và năng lực, ví như ngọc ẩn trong đá.',
      actionableAdviceVi: 'Hãy tự đối chiếu qua những việc bạn đã học và làm được.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 4.2.10',
    };
  }
  if (rule.id === 'VM-CC-035' && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const palace = 'Tài Bạch';
    return {
      ...base,
      when: all(
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace },
        { op: 'star_in_palace', star: 'Thiên Mã', palace },
      ),
      claimVi: 'Hóa Lộc gặp Thiên Mã tại Tài Bạch. Sách liên hệ tổ hợp với nguồn thu từ buôn bán hoặc làm việc xa.',
      actionableAdviceVi: 'Khi đối chiếu nguồn thu ở nơi khác, hãy tính cả chi phí và thời gian di chuyển.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 12.44',
    };
  }
  if (rule.id === 'VM-CC-036' && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const palace = 'Thiên Di';
    return {
      ...base,
      when: all(
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace },
        { op: 'star_in_palace', star: 'Thiên Mã', palace },
      ),
      claimVi: 'Hóa Lộc và Thiên Mã cùng ở Thiên Di theo điều kiện của ứng dụng. Mục Lộc Mã có nói về làm ăn lưu động nhưng không nêu rõ loại Lộc ở ngay đoạn này; không dùng dấu hiệu để dự báo thu nhập.',
      actionableAdviceVi: 'So sánh cơ hội, chi phí và điều kiện làm việc thực tế ở hai nơi trước khi quyết định.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Đối chiếu giới hạn · Tân Biên II mục 10.29; Toàn Thư mục Thiên Mã, dòng 1550',
    };
  }
  if (rule.id === 'VM-CC-039' && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const palace = 'Tài Bạch';
    return {
      ...base,
      when: all(
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace },
        { op: 'star_in_palace', star: 'Địa Không', palace },
        { op: 'star_in_palace', star: 'Địa Kiếp', palace },
      ),
      claimVi: 'Hóa Lộc gặp đủ Địa Không và Địa Kiếp ở Tài Bạch. Sách lưu ý hao tốn tiền, ngay cả khi có yếu tố thuận về nguồn thu.',
      actionableAdviceVi: 'Hãy xem số tiền còn lại sau chi phí khi tự đối chiếu với tình hình thực tế.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 12.43',
    };
  }
  if (rule.id === 'VM-CC-049' && rule.silo === 'nam-phai') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    const palace = 'Phúc Đức';
    return {
      ...base,
      when: all(
        { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace },
        { op: 'star_in_palace', star: 'Địa Không', palace },
        { op: 'star_in_palace', star: 'Địa Kiếp', palace },
      ),
      claimVi: 'Hóa Kỵ, Địa Không và Địa Kiếp đồng cung Phúc Đức. Sách lưu ý họ hàng có thể xa cách và suy giảm sự gắn kết.',
      actionableAdviceVi: 'Bạn có thể tự đối chiếu qua cách người thân giữ liên lạc và cùng giải quyết việc chung.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 6.1.53',
    };
  }
  if (!rule.classicalSource.includes('Tân Biên') && rule.id !== 'VM-CC-038') return rule;
  if (rule.id === 'VM-CC-004') {
    const { hanziOriginal, hanViet, literalMeaningVi, rarityPct, frequencyBps, ...base } = rule;
    return {
      ...base,
      when: all({ op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
        meets('Văn Xương'), meets('Văn Khúc')),
      claimVi: 'Tử Vi tọa Mệnh, gặp Văn Xương và Văn Khúc hội hợp. Sách xem đây là tổ hợp thuận về điều kiện vật chất.',
      actionableAdviceVi: 'Khi cân nhắc công việc, hãy đối chiếu cơ hội thực tế và kinh nghiệm của bạn.',
      classicalStatus: 'editorial_synthesis',
      classicalSource: 'Diễn giải theo điều kiện trong Tân Biên, phần II mục 4.2.1',
    };
  }
  let when = rule.when;
  let claimVi = rule.claimVi;
  let actionableAdviceVi = rule.actionableAdviceVi;
  let reference = topicSections[rule.id] ?? '';
  switch (rule.id) {
    case 'VM-CC-031':
      reference = '19.2.7';
      when = { op: 'or', args: ['Mệnh', 'Quan Lộc'].map(palace => all(
        { op: 'palace_branch_in', palace, branches: [3, 9] },
        { op: 'star_in_palace', palace, star: 'Cự Môn' },
        { op: 'star_in_palace', palace, star: 'Thiên Cơ' },
      )) };
      claimVi = 'Cự Môn và Thiên Cơ đồng cung tại Mão hoặc Dậu ở Mệnh hay Quan Lộc. Sách xếp cách này vào nhóm thuận về danh chức.';
      actionableAdviceVi = 'Hãy đối chiếu hướng công việc với kỹ năng và kinh nghiệm thực tế.';
      break;
    case 'VM-CC-071':
      reference = '4.2.9';
      when = all(
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 11] },
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Tham Lang' },
        { op: 'or', args: ['Kình Dương', 'Đà La'].map(star => (
          { op: 'star_in_palace', palace: 'Mệnh', star }
        )) },
      );
      claimVi = 'Tham Lang tọa Mệnh ở Tý hoặc Hợi và đồng cung với Kình Dương hoặc Đà La. Sách gọi trường hợp này là Phiếm Thủy Đào Hoa và nhắc đến xu hướng hay dịch chuyển.';
      actionableAdviceVi = 'Nếu thấy mình hay đổi môi trường, hãy tự đối chiếu lý do và những ưu tiên thực tế.';
      break;
    case 'VM-CC-072':
      reference = '19.2.19';
      when = { op: 'or', args: ['Mệnh', 'Quan Lộc'].map(palace => all(
        { op: 'palace_branch_in', palace, branches: [6] },
        { op: 'star_in_palace', palace, star: 'Kình Dương' },
        projectsFromAnotherPalace('Thiên Hình', palace),
        projectsFromAnotherPalace('Thiên Mã', palace),
      )) };
      claimVi = 'Kình Dương tọa Ngọ ở Mệnh hoặc Quan Lộc, có Thiên Hình và Thiên Mã chiếu về. Sách xếp riêng tổ hợp này vào nhóm cách cục về danh chức.';
      actionableAdviceVi = 'Khi cân nhắc việc có áp lực cao, hãy đối chiếu với kỹ năng và kinh nghiệm của mình.';
      break;
    case 'VM-CC-078':
      reference = '19.2.3–4';
      when = courtCombination('Tử Vi', ['Tả Phụ', 'Hữu Bật'],
        ['Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Long Trì', 'Phượng Các']);
      claimVi = 'Tử Vi sáng tọa Mệnh hoặc Quan Lộc, có Tả Hữu hợp chiếu và đủ sáu sao hội hợp. Sách xếp tổ hợp này vào nhóm thuận về danh chức.';
      break;
    case 'VM-CC-079':
      reference = '19.2.5';
      when = { op: 'or', args: [
        courtCombination('Thiên Phủ', ['Thiên Tướng']),
        courtCombination('Thiên Tướng', ['Thiên Phủ']),
      ] };
      claimVi = 'Thiên Phủ hoặc Thiên Tướng sáng tọa Mệnh hay Quan Lộc và được sao còn lại chiếu về. Sách xếp tổ hợp này vào nhóm thuận về danh chức.';
      break;
    case 'VM-CC-038':
    case 'VM-CC-080':
      reference = '19.2.23';
      when = { op: 'or', args: ['Mệnh', 'Quan Lộc'].map(palace =>
        all(...['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'].map(star => projectsFromAnotherPalace(star, palace))),
      ) };
      claimVi = 'Hóa Khoa, Hóa Quyền và Hóa Lộc cùng chiếu về Mệnh hoặc Quan Lộc. Sách xếp đây là cách Khoa Quyền Lộc Củng, thuận về danh chức.';
      actionableAdviceVi = 'Hãy đối chiếu cơ hội công việc với trách nhiệm, quyền hạn và cách chuyên môn được ghi nhận.';
      break;
    case 'VM-CC-086':
      reference = '19.2.11';
      when = { op: 'or', args: ['Mệnh', 'Quan Lộc'].map(palace => all(
        { op: 'palace_branch_in', palace, branches: [11] },
        { op: 'star_in_palace', palace, star: 'Thái Âm' },
      )) };
      claimVi = 'Thái Âm tọa Hợi ở Mệnh hoặc Quan Lộc. Sách gọi đây là Nguyệt Lãng Thiên Môn và xếp vào nhóm cách cục về danh chức.';
      actionableAdviceVi = 'Hãy đối chiếu cơ hội được ghi nhận với việc bạn đã làm và phản hồi thực tế.';
      break;
    case 'VM-CC-093':
      reference = '1.6, tr. 31–32';
      claimVi = 'Mệnh không có chính tinh. Cần đối chiếu sao ở Thiên Di với các sao tại Mệnh và sao hội hợp trước khi nhận xét tính cách.';
      break;
  }
  // A mixed bibliography or a translated predicate does not establish a verbatim citation.
  const { hanziOriginal, hanViet, literalMeaningVi, ...base } = rule;
  const source = reference ? 'Tân Biên, phần II mục ' + reference : rule.classicalSource;
  const { rarityPct, frequencyBps, ...withoutFrequency } = base;
  return { ...(when === rule.when ? base : withoutFrequency), when, claimVi, actionableAdviceVi, classicalStatus: 'editorial_synthesis',
    classicalSource: topicSections[rule.id] ? 'Đối chiếu chủ đề · ' + source + ' · Lời diễn giải của ứng dụng'
      : reference ? 'Diễn giải theo điều kiện trong ' + source
      : 'Tổng hợp chưa xác minh từng luận điểm · ' + source };
}
