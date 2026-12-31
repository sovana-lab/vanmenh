import { applyRemainingEvidenceReview } from './remaining-evidence-review.mjs';
import { applyReleaseLiuyaoReview } from './release-liuyao-review.mjs';
import { applyNamPhaiContextReview } from './nam-phai-context-review.mjs';

// Source audit. A source reference alone is not proof of a literal quotation.
// Preserve contested historical variants for the inspector, never certify them as quotes.
export const disputedReview = {
  'VM-CC-091': 'Canh · Cấu hình Nam Phái đặt Khoa ở Thiên Đồng và Kỵ ở Thái Âm. Hai bản sách đang đối chiếu ghi Khoa ở Thái Âm và Kỵ ở Thiên Đồng.',
  'VM-CC-092': 'Nhâm · Cấu hình Nam Phái dùng Thiên Phủ Hóa Khoa như bản Toàn Thư. Cấu hình mang tên Toàn Thư dùng Tả Phụ Hóa Khoa như bảng của Thái Thứ Lang.',
  'VM-TT-014': 'Toàn Thư, dòng 633 và 907. Có tên cách, nhưng câu phú chưa xác lập duy nhất cặp vị trí Tỵ và Dậu.',
  'VM-TT-028': 'Toàn Thư, dòng 628 và 921. Có tên cách, nhưng chưa đủ căn cứ để đồng nhất ám Lộc với Lộc Tồn đối cung.',
  'VM-TT-031': 'Toàn Thư, dòng 929. Có luận về Mã gặp Không Vong. Quy đổi thành Tuần hoặc Triệt tại Mệnh là giả định của ứng dụng.',
  'VM-TT-032': 'Toàn Thư, dòng 930. Nhật Nguyệt phản bối và Cự Ám cần xét đồng thời. Một trong hai sao hãm chưa đủ xác nhận.',
  'VM-TT-035': 'Toàn Thư, dòng 933. Cần xét Tứ Sát, Mệnh, Thân và thế hãm. Ngưỡng hai sao tại Mệnh là quy ước của ứng dụng.',
};

// 0 = Tý. Require the placement actually named by the claim, even if
// two co-located stars usually imply the same branch in a complete chart.
const placements = {
  '008': [4, 10], '010': [2, 8], '013': [0], '014': [2, 8], '015': [2, 8],
  '021': [0, 6], '022': [3, 9], '024': [5, 11], '027': [3], '028': [11],
  '030': [2], '032': [0, 6], '034': [1, 7], '048': [5, 11],
};

const meets = (star, palace = 'Mệnh') => ({ op: 'star_in_tam_phuong', palace, star });
const all = (...args) => ({ op: 'and', args });
const projectsFromAnotherPalace = (star, palace) => all(
  { op: 'star_in_tam_phuong', star, palace },
  { op: 'not', arg: { op: 'star_in_palace', star, palace } },
);
const alternatingPlacement = (first, second) => ({
  op: 'or',
  args: ['Mệnh', 'Quan Lộc'].flatMap((palace) =>
    [[first, second], [second, first]].map(([resident, projecting]) =>
      all({ op: 'star_in_palace', palace, star: resident }, projectsFromAnotherPalace(projecting, palace))
    )
  ),
});
const courtCombination = (resident, projecting, companions = []) => ({
  op: 'or',
  args: ['Mệnh', 'Quan Lộc'].map((palace) =>
    all(
      { op: 'star_brightness_in', star: resident, palace, levels: ['Miếu', 'Vượng', 'Đắc'] },
      ...projecting.map((star) => projectsFromAnotherPalace(star, palace)),
      ...companions.map((star) => ({ op: 'star_in_tam_phuong', star, palace }))
    )
  ),
});

function normalizeCompileTimeAstAndSafety(rule) {
  if (rule.silo === 'bac-phai-phi-tinh' && !rule.subTradition) {
    rule.subTradition = 'kham-thien-phi-tinh';
  }
  if (rule.silo === 'nam-phai') {
    if (rule.id === 'VM-CC-003') {
      rule.when = all(
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Tử Vi' },
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Tả Phụ' },
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Hữu Bật' }
      );
    } else if (rule.id === 'VM-CC-006') {
      rule.when = all(
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Tử Vi' },
        meets('Địa Không'),
        meets('Địa Kiếp')
      );
    } else if (rule.id === 'VM-CC-005') {
      rule.when = alternatingPlacement('Thiên Khôi', 'Thiên Việt');
    } else if (rule.id === 'VM-CC-041') {
      rule.when = alternatingPlacement('Văn Xương', 'Văn Khúc');
    } else if (rule.id === 'VM-CC-020') {
      rule.when = all(
        { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
        { op: 'star_in_palace', star: 'Linh Tinh', palace: 'Mệnh' }
      );
    } else if (rule.id === 'VM-CC-029') {
      const brightInTrine = (star) => ({
        op: 'or',
        args: ['Quan Lộc', 'Tài Bạch'].map((palace) => ({
          op: 'star_brightness_in', palace, star, levels: ['Miếu', 'Vượng', 'Đắc'],
        })),
      });
      rule.when = all(
        { op: 'vo_chinh_dieu', palace: 'Mệnh', value: true },
        brightInTrine('Thái Dương'),
        brightInTrine('Thái Âm')
      );
    } else if (rule.id === 'VM-CC-032' || rule.id === 'VM-CC-088') {
      rule.when = all(
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 6] },
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Cự Môn' },
        ...['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'].map((s) => meets(s))
      );
      if (rule.id === 'VM-CC-088') {
        rule.polarity = 'CAT';
      }
    } else if (rule.id === 'VM-CC-035') {
      rule.when = all(
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch' },
        { op: 'star_in_palace', star: 'Thiên Mã', palace: 'Tài Bạch' }
      );
    } else if (rule.id === 'VM-CC-036') {
      rule.when = all(
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Thiên Di' },
        { op: 'star_in_palace', star: 'Thiên Mã', palace: 'Thiên Di' }
      );
    } else if (rule.id === 'VM-CC-039') {
      rule.when = all(
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch' },
        { op: 'star_in_palace', star: 'Địa Không', palace: 'Tài Bạch' },
        { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Tài Bạch' }
      );
    } else if (rule.id === 'VM-CC-049') {
      rule.when = all(
        { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Phúc Đức' },
        { op: 'star_in_palace', star: 'Địa Không', palace: 'Phúc Đức' },
        { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Phúc Đức' }
      );
    }
  }

  if (rule.classicalSource?.includes('Tân Biên') || rule.id === 'VM-CC-038') {
    if (rule.id === 'VM-CC-004') {
      rule.when = all(
        { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
        meets('Văn Xương'),
        meets('Văn Khúc')
      );
    } else if (rule.id === 'VM-CC-031') {
      rule.when = {
        op: 'or',
        args: ['Mệnh', 'Quan Lộc'].map((palace) => all(
          { op: 'palace_branch_in', palace, branches: [3, 9] },
          { op: 'star_in_palace', palace, star: 'Cự Môn' },
          { op: 'star_in_palace', palace, star: 'Thiên Cơ' }
        )),
      };
    } else if (rule.id === 'VM-CC-071') {
      rule.when = all(
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 11] },
        { op: 'star_in_palace', palace: 'Mệnh', star: 'Tham Lang' },
        {
          op: 'or',
          args: ['Kình Dương', 'Đà La'].map((star) => ({ op: 'star_in_palace', palace: 'Mệnh', star })),
        }
      );
    } else if (rule.id === 'VM-CC-072') {
      rule.when = {
        op: 'or',
        args: ['Mệnh', 'Quan Lộc'].map((palace) => all(
          { op: 'palace_branch_in', palace, branches: [6] },
          { op: 'star_in_palace', palace, star: 'Kình Dương' },
          projectsFromAnotherPalace('Thiên Hình', palace),
          projectsFromAnotherPalace('Thiên Mã', palace)
        )),
      };
    } else if (rule.id === 'VM-CC-078') {
      rule.when = {
        op: 'or',
        args: ['Mệnh', 'Quan Lộc'].map((palace) =>
          all(
            { op: 'star_brightness_in', star: 'Tử Vi', palace, levels: ['Miếu', 'Vượng', 'Đắc'] },
            projectsFromAnotherPalace('Tả Phụ', palace),
            projectsFromAnotherPalace('Hữu Bật', palace),
            {
              op: 'or',
              args: [
                'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Long Trì', 'Phượng Các',
              ].map((star) => ({ op: 'star_in_tam_phuong', star, palace })),
            }
          )
        ),
      };
    } else if (rule.id === 'VM-CC-079') {
      rule.when = {
        op: 'or',
        args: [
          courtCombination('Thiên Phủ', ['Thiên Tướng']),
          courtCombination('Thiên Tướng', ['Thiên Phủ']),
        ],
      };
    } else if (rule.id === 'VM-CC-038' || rule.id === 'VM-CC-080') {
      rule.when = {
        op: 'or',
        args: ['Mệnh', 'Quan Lộc'].map((palace) =>
          all(...['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'].map((star) => projectsFromAnotherPalace(star, palace)))
        ),
      };
    } else if (rule.id === 'VM-CC-086') {
      rule.when = {
        op: 'or',
        args: ['Mệnh', 'Quan Lộc'].map((palace) => all(
          { op: 'palace_branch_in', palace, branches: [11] },
          { op: 'star_in_palace', palace, star: 'Thái Âm' }
        )),
      };
    }
  }

  // Clean non-clinical medical/organ terms in VM-CT-* / VM-ST-* at compile time
  if (rule.id === 'VM-CT-147') {
    rule.claimVi = rule.claimVi.replace(/,\s*phẫu thuật ngoại khoa/i, '');
  } else if (rule.id === 'VM-CT-154') {
    rule.actionableAdviceVi = rule.actionableAdviceVi.replace(/của hệ thần kinh giao cảm/i, 'trong nhịp sinh hoạt hằng ngày');
  } else if (rule.id === 'VM-CT-204') {
    rule.claimVi = rule.claimVi.replace(/,\s*sức khỏe thị lực hoặc tim mạch của bậc sinh thành cần được quan tâm từ sớm/i, ' nên cần sự quan tâm ấm áp và chia sẻ gánh lo từ con cái');
    rule.actionableAdviceVi = 'Sắp xếp thời gian thăm hỏi đều đặn và san sẻ bớt gánh lo thường nhật cho cha mẹ sớm nhất có thể.';
  } else if (rule.id === 'VM-CT-240') {
    rule.actionableAdviceVi = 'Chọn thời điểm bình tĩnh để trao đổi việc quan trọng và quan tâm thiết thực đến nhịp sinh hoạt của cha mẹ.';
  } else if (rule.id === 'VM-CT-324') {
    rule.actionableAdviceVi = 'Chủ động quan tâm đời sống sinh hoạt của cha mẹ và hóa giải khoảng cách bằng sự chân thành.';
  } else if (rule.id === 'VM-CT-336') {
    rule.actionableAdviceVi = 'Chủ động xây dựng nền tảng ổn định cho gia đình hiện tại và chăm lo giấc ngủ, nhịp sinh hoạt cho cha mẹ.';
  } else if (rule.id.startsWith('VM-ST-') && rule.domain === 'tat_ach') {
    rule.actionableAdviceVi = rule.actionableAdviceVi.replace(/và khám sức khỏe định kỳ/i, 'và giữ nhịp sinh hoạt cân bằng');
  }
}

export function reviewSource(rule) {
  normalizeCompileTimeAstAndSafety(rule);
  if (rule.id.startsWith('VM-CT-') && Number(rule.id.slice(6)) <= 336) {
    // A blocking star can modify interpretation, never the natal brightness.
    const c = rule.when.op === 'and' ? rule.when.args[1]?.args?.[0] : rule.when;
    if (c?.op !== 'star_brightness_in') throw new Error('Check CT condition ' + rule.id);
    const neutral = c.star === 'Tử Vi' || c.star === 'Thiên Phủ';
    if (neutral && c.levels.includes('Bình')) {
      rule.when = { ...c, levels: ['Bình'] };
      rule.claimVi = rule.claimVi
        .replace(/kém sáng hoặc phùng Tuần Triệt|gặp Tuần Triệt hoặc bình hòa|phùng Không hoặc kém sáng/giu, 'bình hòa')
        .replace(/ (?:hoặc|hay) (?:gặp|ngộ|bị) (?:Tuần Triệt|Không vong)(?: án ngữ)?/giu, '');
    } else if (c.star === 'Thất Sát' && c.levels.includes('Hãm')) {
      rule.when = { ...c, levels: ['Hãm'] };
      rule.claimVi = rule.claimVi.replace('hãm/bình', 'hãm');
    }
    if (c.palace === 'Tật Ách') {
      const level = rule.when.levels.length > 1 ? 'miếu, vượng hoặc đắc' : rule.when.levels[0].toLowerCase();
      rule.claimVi = `${c.star} tại Tật Ách ở thế ${level}. Đây là cách phân loại vị trí sao, không thể dùng để xác định bệnh hay sức khỏe của bạn.`;
      rule.actionableAdviceVi = 'Hãy đối chiếu với nhịp sinh hoạt thực tế thay vì suy đoán bệnh từ lá số.';
      rule.polarity = 'TRUNG';
    } else if (c.levels.includes('Đắc') && c.levels.includes('Miếu')) {
      rule.claimVi = rule.claimVi.replace(/miếu vượng|đắc địa|đắc vị/iu, 'ở thế miếu, vượng hoặc đắc');
    }
  }
  if (applyNamPhaiContextReview(rule)) {
    if (rule.id === 'VM-CT-347' || rule.id === 'VM-CT-348') {
      rule.claimVi = rule.claimVi.replace(
        /bệnh, di truyền hoặc mức độ rủi ro sức khỏe/i,
        'bệnh hay mức độ rủi ro cá nhân'
      );
    }
    return;
  }
  if (rule.id === 'VM-CT-115' || rule.id === 'VM-CT-163' || rule.id === 'VM-CT-103') {
    const [section, observation] = {
      'VM-CT-115': ['14.10', 'Cự Môn ở Phu Thê có thể gợi một đôi khá hợp nhau nhưng vẫn hay tranh luận. Khi bất đồng, hãy để ý người kia hiểu câu nói của mình ra sao.'],
      'VM-CT-163': ['14.14, Phá Quân', 'Phá Quân ở Phu Thê cần xét sao đi cùng. Điều kiện vật chất thuận lợi chưa nói lên cách hai người giải quyết những thay đổi trong đời sống chung.'],
      'VM-CT-103': ['14.9', 'Với Tham Lang ở Phu Thê, sự thu hút ban đầu có thể đi cùng cảm giác bất an. Hãy thống nhất điều mỗi người coi là ranh giới trong quan hệ.'],
    }[rule.id];
    rule.polarity = 'TRUNG';
    rule.claimVi = observation;
    rule.classicalSource = 'Tử Vi Đẩu Số Tân Biên · Phần II mục ' + section;
  }
  if (rule.id === 'VM-CT-151' || rule.id === 'VM-ST-027') {
    const pair = rule.id === 'VM-ST-027';
    delete rule.hanziOriginal;
    delete rule.hanViet;
    delete rule.literalMeaningVi;
    rule.classicalStatus = 'editorial_synthesis';
    rule.polarity = 'TRUNG';
    rule.classicalSource = 'Tử Vi Đẩu Số Tân Biên · Phần II mục 14.13 · Thất Sát ở Phu Thê';
    rule.claimVi = pair
      ? 'Tử Vi và Thất Sát cùng ở Phu Thê. Sách lưu ý trở ngại lúc đầu. Khi cả hai cùng muốn quyết định, cần thống nhất cách giải quyết bất đồng.'
      : 'Thất Sát ở Phu Thê dù sáng vẫn cần xét vị trí và sao đi cùng. Sự quyết đoán có thể giúp hai người giải quyết việc chung, nhưng cũng dễ thành áp đặt nếu chỉ một người quyết.';
    rule.actionableAdviceVi = 'Trước một quyết định chung, hãy để mỗi người nói rõ điều mình chưa đồng ý.';
    return;
  }
  if (rule.id === 'VM-BP-040' || rule.id === 'VM-TH40-035') {
    // The text mentions general chart judgment or a different star. Neither
    // verifies the entire predicate used by the application.
    delete rule.hanziOriginal;
    delete rule.hanViet;
    delete rule.literalMeaningVi;
    rule.classicalStatus = 'editorial_synthesis';
    if (rule.id === 'VM-BP-040') {
      rule.classicalSource = 'Tổng hợp Bắc Phái · Toàn Thư dòng 960 chỉ nêu nguyên tắc xem Mệnh, không nêu Lai Nhân Cung';
    } else {
      rule.classicalSource = 'Tổng hợp Tứ Hóa · Tân Biên dòng 518 và Toàn Thư dòng 1704 khác nhau về sao Hóa Khoa';
      rule.claimVi = 'Tuổi Nhâm có Tả Phụ hội Mệnh. Bảng Tứ Hóa của Thái Thứ Lang đặt Khoa ở Tả Phụ, còn bản Toàn Thư đang đối chiếu đặt Khoa ở Thiên Phủ.';
      rule.actionableAdviceVi = 'Cần chọn cùng một bảng an sao khi so sánh hai lá số.';
    }
    return;
  }
  const branches = rule.id.startsWith('VM-CC-') && placements[rule.id.slice(6)];
  if (branches && rule.when.op === 'and' && !rule.when.args.some(x => x.op === 'palace_branch_in')) {
    const palace = rule.when.args[0].palace;
    if (!palace) throw new Error('Missing palace for ' + rule.id);
    rule.when = { op: 'and', args: [...rule.when.args, { op: 'palace_branch_in', palace, branches }] };
  }
  if (rule.id === 'VM-CC-036') {
    rule.polarity = 'TRUNG';
    rule.classicalSource = 'Đối chiếu giới hạn · Toàn Thư mục Thiên Mã, dòng 1550; Tân Biên II mục 10.29';
    rule.claimVi = 'Có Thiên Mã ở Thiên Di và sao Lộc hội chiếu. Các đoạn về Lộc Mã không xác nhận rằng mọi kiểu hội chiếu đều tương đương, hay rằng đi xa sẽ phát tài.';
    rule.actionableAdviceVi = 'So sánh điều kiện làm việc thực tế ở hai nơi trước khi quyết định.';
  }
  if (rule.id === 'VM-CC-040') {
    rule.classicalSource = 'Tử Vi Đẩu Số Tân Biên · mục 3.30, Thiên Mã';
    rule.claimVi = 'Thiên Mã tại Thiên Di gặp dấu hiệu cản trở. Sách phân biệt Đà La đồng cung hoặc xung chiếu (Chiết Túc Mã) với Tuần hoặc Triệt án ngữ (Tử Mã).';
    rule.actionableAdviceVi = 'Nếu phải di chuyển, hãy dành thời gian dự phòng cho thay đổi lịch trình.';
  }
  if (rule.id === 'VM-CC-042') {
    rule.classicalSource = 'Tử Vi Đẩu Số Toàn Thư · dòng 2345, điều kiện khác với quy tắc ứng dụng';
    rule.claimVi = 'Có dấu hiệu liên quan đến Xương hoặc Khúc và Hóa Kỵ ở Quan Lộc. Chuyện hợp đồng là ví dụ hiện đại, không phải dự báo sự cố.';
    rule.actionableAdviceVi = 'Khi bàn giao văn bản, kiểm tra ngày tháng và nội dung đã thống nhất.';
  }
  if (rule.id === 'VM-CC-046') {
    rule.classicalSource = 'Tử Vi Đẩu Số Tân Biên · mục 14.34';
    rule.claimVi = 'Tuần hoặc Triệt ở Phu Thê gợi ý xem xét những trở ngại khi hai người lập kế hoạch chung. Dấu hiệu này không xác định kết cục của mối quan hệ.';
    rule.actionableAdviceVi = 'Hãy trao đổi về thời điểm, khoảng cách và những cam kết mỗi người có thể thực hiện.';
  }
  if (rule.id === 'VM-CC-047') {
    rule.classicalSource = 'Tử Vi Đẩu Số Tân Biên · mục 7.32, điều kiện loại Địa Kiếp do ứng dụng bổ sung';
    rule.claimVi = 'Có Tuần ở Điền Trạch. Cần xem các sao tại cung trước khi bàn về thuận lợi hay trở ngại trong chuyện nơi ở.';
    rule.actionableAdviceVi = 'Không suy từ vị trí này rằng căn nhà đầu tiên sẽ phải sửa chữa.';
  }
  if (rule.id === 'VM-CC-034') {
    rule.classicalSource = 'Tổng hợp Vận Mệnh · Đối chiếu Tân Biên mục 19.2.14 (khác điều kiện)';
    rule.claimVi = 'Mặt Trời và Mặt Trăng cùng ở cung Phu Thê. Đây là quan sát trên lá số, chưa đủ để nhận cách Nhật Nguyệt Đồng Lâm trong sách.';
    rule.actionableAdviceVi = 'Khi bất đồng, thử hỏi xem hai người đang khác mục tiêu hay chỉ khác cách thực hiện.';
  }
  if (rule.id === 'VM-CC-064') {
    rule.polarity = 'TRUNG';
    rule.claimVi = 'Kình Dương ở Mệnh, Thiên Mã hội chiếu. Chỉ hai dấu hiệu này chưa đủ xác nhận cách Mã Đầu Đới Kiếm.';
    rule.actionableAdviceVi = 'Đối chiếu từng bản sách trước khi dùng tên cách cục.';
    rule.classicalSource = 'Tử Vi Đẩu Số Toàn Thư · Định Quý Cục, dòng 905 · Không đồng nhất với quy ước của ứng dụng';
  }
  if (rule.id === 'VM-LY-024') {
    rule.claimVi = 'Hào Thế vượng và khắc Ứng. Muốn xét việc cầu tài còn cần xét hào Tài và Phúc, chưa thể kết luận có lợi.';
    rule.actionableAdviceVi = 'Không dùng hai dấu hiệu này để quyết định giao dịch.';
  }
  // Sections 8 (table headings L509, Canh L516, Nhâm L518) and
  // 安四化訣 L1702–1704 in the local editions. School presets can differ.
  if (['VM-CC-051', 'VM-CC-053', 'VM-CC-055', 'VM-CC-057', 'VM-CC-059',
       'VM-CC-061', 'VM-CC-062'].includes(rule.id)) {
    const nham = ['VM-CC-061', 'VM-CC-062'].includes(rule.id);
    const preset = rule.id === 'VM-CC-062' ? 'Toàn Thư' : 'Nam Phái';
    const position = rule.when.args[1];
    const placement = position.op === 'star_in_palace' ? 'tại' : 'trong tam phương của';
    const variant = nham
      ? 'Bản Toàn Thư ghi Thiên Phủ Hóa Khoa, bảng Tân Biên ghi Tả Phụ Hóa Khoa.'
      : 'Cả bảng Tân Biên và bản Toàn Thư đang đối chiếu đều ghi Thái Âm Hóa Khoa, Thiên Đồng Hóa Kỵ.';
    const transform = position.star === 'Thái Âm' ? 'Kỵ' : 'Khoa';
    rule.classicalSource = 'Quy ước ' + preset + ' của ứng dụng · Đối chiếu Tân Biên, bảng Tứ Hóa và Toàn Thư, An Tứ Hóa Quyết';
    rule.claimVi = `Theo cấu hình ${preset} cho tuổi ${nham ? 'Nhâm' : 'Canh'}, ${position.star} Hóa ${transform} ${placement} cung ${position.palace}. ${variant}`;
    rule.actionableAdviceVi = 'Kiểm tra hệ an sao đang chọn trước khi đối chiếu. Chỉ riêng vị trí này chưa đủ để luận sự việc.';
    rule.classicalStatus = 'editorial_synthesis';
    return;
  }
  const dispute = disputedReview[rule.id];
  if (dispute) {
    if (rule.classicalStatus !== 'disputed') throw new Error('Review variant before changing ' + rule.id);
    rule.claimVi = dispute;
    rule.literalMeaningVi = dispute;
    rule.actionableAdviceVi = 'Chỉ dùng để đối chiếu cách luận. Không suy ra kết quả chắc chắn từ dấu hiệu này.';
    return;
  }
  if (
    rule.silo === 'liuyao' &&
    rule.when.op === 'liuyao_line_diagnostic' &&
    rule.when.target === 'DUNG_THAN'
  ) {
    // The current solver resolves this diagnostic by slot in the visible
    // hexagram. A hidden Dụng Thần can share the slot with a different Phi line.
    rule.when = { op: 'and', args: [
      { op: 'liuyao_dung_than_status', source: 'HEXAGRAM_LINE' },
      rule.when,
    ] };
  }
  if (applyReleaseLiuyaoReview(rule) || applyRemainingEvidenceReview(rule)) return;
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
