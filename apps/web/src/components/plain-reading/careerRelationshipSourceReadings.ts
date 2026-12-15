import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import { focusPalaceNotes, hoaKyPalaceNotes } from '../../lib/hanVietGlossary';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
  type GroundedReadingNote,
} from './groundedNote';

const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);

function isPalaceClear(palace: WebPalaceViewModel): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    ![...palace.majorStars, ...palace.minorStars].some(
      (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
    );
}

function flipAndCueForGlossaryNote(
  section: string,
  palace: WebPalaceViewModel,
): { flipConditionVi: string; practicalCueVi?: string } {
  switch (section) {
    case '8.3':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Tỵ/Hợi; đổi hướng ở Mão hoặc khi có chính tinh khác đồng cung'),
        practicalCueVi: `Với Thiên Đồng tại Quan Lộc ${palace.branchVi}, có thể cân nhắc các môi trường làm việc linh hoạt hoặc có yếu tố di chuyển thay vì đóng khung một vị trí cố định.`,
      };
    case '8.12':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Lương đơn thủ trực tiếp tại Sửu/Mùi; đổi hướng ở chi khác hoặc khi đồng cung Thái Dương, Thiên Cơ, Thiên Đồng'),
        practicalCueVi: `Với Thiên Lương đơn thủ tại Quan Lộc ${palace.branchVi}, có thể lấy các lĩnh vực nặng về chuyên môn phục vụ, hướng dẫn hoặc trao đổi thực tế làm mốc đối chiếu với nền tảng học tập hiện có.`,
      };
    case '8.13':
      return {
        flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), và đổi hẳn khi rơi sang Thìn/Tuất (Hãm) hoặc đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
        practicalCueVi: `Với Thất Sát (Miếu) tại Quan Lộc ${palace.branchVi}, nên chia rõ mục tiêu thử thách thành từng chặng để giảm rủi ro dồn áp lực cùng lúc.`,
      };
    case '8.15':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Quan Lộc; thiếu một trong hai sao sẽ không giữ nhánh này'),
      };
    case '8.18':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Quan Lộc; đổi hướng nếu bị Tuần, Triệt, Kình Dương hoặc Hóa Kỵ tác động'),
      };
    case '8.22':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Quan Lộc; nếu ở cung khác (như Phu Thê hay Tài Bạch) thì chủ đề thay đổi'),
      };
    case '8.39':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Bạch Hổ và Tấu Thư cùng cư trực tiếp tại Quan Lộc'),
      };
    case '14.3':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Mão; khác với Tỵ/Hợi ở Quan Lộc và đổi hướng ở chi khác hoặc khi có chính tinh đồng cung'),
      };
    case '14.8':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thái Âm đơn thủ trực tiếp tại Dậu/Tuất/Hợi; đổi hướng ở các chi khác hoặc khi có chính tinh đồng cung'),
      };
    case '14.13':
      return {
        flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
        practicalCueVi: `Với Thất Sát tại Phu Thê ${palace.branchVi}, khi cả hai đều có chính kiến mạnh, việc thống nhất cách trao đổi khi bất đồng quan trọng hơn việc phân thắng thua.`,
      };
    case '14.16':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Phu Thê'),
      };
    case '14.23':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Phu Thê'),
      };
    case '14.24':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Phu Thê; khác với Thiên Mã ở Quan Lộc hay Tài Bạch'),
      };
    case '14.25':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Thái Tuế cư trực tiếp tại Phu Thê; một phụ tinh đơn lẻ đổi sắc thái mạnh theo chính tinh và các sao đồng cung'),
      };
    case '14.26':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Phục Binh cư trực tiếp tại Phu Thê'),
      };
    case '14.28':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Ân Quang và Thiên Quý cùng cư trực tiếp tại Phu Thê'),
      };
    default:
      return { flipConditionVi: buildFlipCondition() };
  }
}

function focusStarExtraNotes(palace: WebPalaceViewModel): GroundedReadingNote[] {
  const out: GroundedReadingNote[] = [];
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const clear = isPalaceClear(palace);
  const career = palace.palaceName === 'Quan Lộc';
  const love = palace.palaceName === 'Phu Thê';
  if (!career && !love) return out;

  // Condition Family 1: Thiên Tướng — II.8.11 & II.14.11 (Hãm đơn thủ Mão/Dậu, Liêm–Tướng Tý/Ngọ, Vũ–Tướng Dần/Thân)
  if (clear && !palace.voChinhDieu && majors.length === 1 && majors[0]?.name === 'Thiên Tướng' &&
      ['Mão', 'Dậu'].includes(palace.branchVi)) {
    const br = formatBrightnessVi(majors[0].brightness);
    if (br === 'Hãm') {
      out.push(career ? {
        term: 'Thiên Tướng',
        section: '8.11',
        palace: 'Quan Lộc',
        condition: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác hẳn với Sửu/Mùi hoặc Tỵ/Hợi (Đắc), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc'),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Quan Lộc ${palace.branchVi}, nên đánh giá đường nghề theo độ bền từng chặng và tích lũy năng lực lõi thay vì kỳ vọng thăng tiến thẳng một mạch.`,
        meaning: 'Nguồn lưu ý vị trí khởi đầu thường khiêm tốn và nhịp thăng tiến dễ lên xuống thất thường. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp của bạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11; đối chiếu độ Hãm tại mục 3.11.',
      } : {
        term: 'Thiên Tướng',
        section: '14.11',
        palace: 'Phu Thê',
        condition: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) có nhiều trở ngại hơn so với Tỵ/Hợi/Sửu/Mùi (Đắc), và đổi hướng khi có Tử Vi, Liêm Trinh hoặc Vũ Khúc đồng cung'),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Phu Thê ${palace.branchVi}, nên cho giai đoạn tìm hiểu và thống nhất kỳ vọng thêm thời gian trước khi cam kết lớn.`,
        meaning: 'Nguồn lưu ý dễ gặp trở ngại trong giai đoạn tiến tới gắn bó và gợi ý chậm nhịp lập gia đình để giảm va chạm. Đây không phải dự báo chia ly hay định sẵn tuổi kết hôn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11; đối chiếu độ Hãm tại mục 3.11.',
      });
    }
  }

  if (clear && !palace.voChinhDieu && majors.length === 2 && majorNames.has('Thiên Tướng')) {
    if (majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(palace.branchVi)) {
      out.push(career ? {
        term: 'Liêm Trinh – Thiên Tướng',
        section: '8.11',
        palace: 'Quan Lộc',
        condition: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi cả Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; đổi hướng nếu tách đơn thủ hoặc có Tuần/Triệt/Kình/Kỵ'),
        meaning: 'Nguồn nhấn vào khả năng đảm nhiệm đồng thời chuyên môn và tổ chức, dễ xây dựng uy tín trong công việc. Đây là hướng đối chiếu, không bảo đảm địa vị hay thu nhập.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11.',
      } : {
        term: 'Liêm Trinh – Thiên Tướng',
        section: '14.11',
        palace: 'Phu Thê',
        condition: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với Vũ–Tướng hay đơn thủ Sửu/Mùi/Tỵ/Hợi'),
        practicalCueVi: `Với Liêm Trinh – Thiên Tướng tại Phu Thê ${palace.branchVi}, nên chú ý hạ nhiệt sớm khi bất đồng quan điểm để tránh tranh luận kéo dài.`,
        meaning: 'Nguồn lưu ý hai người dễ nảy sinh bất hòa nếu thiếu cách dung hòa trong đời sống chung. Đây là điểm cần chú ý, không phải dự báo chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11.',
      });
    }
    if (majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(palace.branchVi)) {
      out.push(career ? {
        term: 'Vũ Khúc – Thiên Tướng',
        section: '8.11',
        palace: 'Quan Lộc',
        condition: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; đổi hướng nếu thiếu một sao hoặc gặp Tuần/Triệt/Kình/Kỵ'),
        meaning: 'Nguồn nêu đường công việc tổ chức lẫn hướng kinh doanh thực tế đều có cơ sở thuận lợi. Đây là góc nhìn tham khảo, không bảo đảm kết quả tài chính.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11.',
      } : {
        term: 'Vũ Khúc – Thiên Tướng',
        section: '14.11',
        palace: 'Phu Thê',
        condition: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; bỏ câu phân vai giới tính của sách'),
        practicalCueVi: `Với Vũ Khúc – Thiên Tướng tại Phu Thê ${palace.branchVi}, khi cả hai đều cứng cỏi, việc phân định rõ ranh giới quyết định chung–riêng giúp giảm xích mích về sau.`,
        meaning: 'Nguồn mô tả cả hai bên đều có cá tính vững, giai đoạn đầu dễ hòa thuận nhưng về sau dễ phát sinh xích mích khi giữ ý riêng. Không dùng đoạn này để gán vai giới tính hay bảo đảm tài sản.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11.',
      });
    }
  }

  // Condition Family 2: Thất Sát — II.8.13 & II.14.13 (Thìn/Tuất Hãm, Tý/Ngọ Phu Thê, Vũ–Sát Mão/Dậu, Tử–Sát Tỵ/Hợi Phu Thê)
  if (clear && !palace.voChinhDieu && majors.length === 1 && majors[0]?.name === 'Thất Sát') {
    const br = formatBrightnessVi(majors[0].brightness);
    if (['Thìn', 'Tuất'].includes(palace.branchVi) && br === 'Hãm') {
      out.push(career ? {
        term: 'Thất Sát',
        section: '8.13',
        palace: 'Quan Lộc',
        condition: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition('Thất Sát tại Thìn/Tuất (Hãm) khác hẳn với Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc'),
        practicalCueVi: `Với Thất Sát (Hãm) tại Quan Lộc ${palace.branchVi}, nên đặt ngưỡng kiểm soát rủi ro rõ ràng trước khi nhận vai trò áp lực cao hoặc đổi hướng đột ngột.`,
        meaning: 'Nguồn lưu ý công việc thiên về thực thi áp lực nhưng khó giữ bền lâu nếu thiếu điểm tựa, rủi ro dễ đi kèm thành quả. Đây không phải dự báo tai họa hay thất bại.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.13; đối chiếu độ Hãm tại mục 3.13.',
      } : {
        term: 'Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng thử thách hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc'),
        practicalCueVi: `Với Thất Sát (Hãm) tại Phu Thê ${palace.branchVi}, nên trao đổi sớm về cách xử lý xung đột và tránh quyết định cảm tính lúc căng thẳng.`,
        meaning: 'Nguồn lưu ý đời sống chung dễ trải qua nhiều thử thách và xung đột cần xử lý kiên nhẫn. Không dùng câu sách để dự báo số lần kết hôn hay tai họa.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Hãm tại mục 3.13.',
      });
    } else if (love && ['Tý', 'Ngọ'].includes(palace.branchVi) && br === 'Miếu') {
      out.push({
        term: 'Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Miếu`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition('Thất Sát tại Tý/Ngọ (Miếu) khác sắc thái với Dần/Thân (Miếu) và Thìn/Tuất (Hãm), cũng khác khi đồng cung Liêm Trinh/Tử Vi/Vũ Khúc'),
        meaning: 'Nguồn lưu ý dễ bất hòa nếu cam kết quá sớm và gợi ý dành đủ thời gian tìm hiểu trước khi gắn bó. Đây là cách đọc để đối chiếu, không dự báo chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Miếu tại mục 3.13.',
      });
    }
  }

  if (clear && !palace.voChinhDieu && majors.length === 2 && majorNames.has('Thất Sát')) {
    if (majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(palace.branchVi)) {
      out.push(career ? {
        term: 'Vũ Khúc – Thất Sát',
        section: '8.13',
        palace: 'Quan Lộc',
        condition: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; đổi hướng nếu đơn thủ hoặc sang cặp Tử–Sát, Liêm–Sát'),
        meaning: 'Nguồn nêu khả năng bứt phá trong việc nặng hoặc môi trường xa, nhưng vị trí công việc dễ lên xuống thất thường. Đây không phải dự báo chắc chắn về thăng trầm.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.13.',
      } : {
        term: 'Vũ Khúc – Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với Tử–Sát (Tỵ/Hợi) hoặc Liêm–Sát (Sửu/Mùi)'),
        practicalCueVi: `Với Vũ Khúc – Thất Sát tại Phu Thê ${palace.branchVi}, cần sớm gỡ những khác biệt nhỏ trước khi tích tụ thành tranh chấp cứng nhắc giữa hai lập trường mạnh.`,
        meaning: 'Nguồn lưu ý mức căng thẳng dễ cao khi cả hai giữ lập trường mạnh và cần ranh giới giao tiếp rõ ràng. Không diễn giải câu sách thành dự báo tai họa hay chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13.',
      });
    }
    if (love && majorNames.has('Tử Vi') && ['Tỵ', 'Hợi'].includes(palace.branchVi)) {
      out.push({
        term: 'Tử Vi – Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Tử Vi và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Tử Vi', 'Thất Sát']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Tử Vi và Thất Sát cùng cư trực tiếp tại Tỵ/Hợi; đổi hướng nếu đơn thủ hoặc đổi cặp chính tinh'),
        meaning: 'Nguồn nêu giai đoạn đầu dễ có trở ngại và gợi ý chậm nhịp cam kết thì dễ ổn định hơn về sau. Đây là cách đọc tham khảo, không định sẵn thời điểm kết hôn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13.',
      });
    }
  }

  // Condition Family 3: Hóa Kỵ — II.8.19 & II.14.22 (cross-ref II.3.26)
  // Guarded conservatively by !tuanTrung && !trietLo in continuous reading.
  const residents = [...palace.majorStars, ...palace.minorStars];
  const kyStar = residents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  if (kyStar && !palace.tuanTrung && !palace.trietLo) {
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    const dacNote = isDac
      ? ` Tại chi ${palace.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa (đỡ nặng phần trở ngại hơn so với các chi khác).`
      : '';
    if (career) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(palace.branchVi) &&
        majorNames.has('Thái Dương') &&
        majorNames.has('Thái Âm');
      const isLiemThamTyHoi =
        ['Tỵ', 'Hợi'].includes(palace.branchVi) &&
        majorNames.has('Liêm Trinh') &&
        majorNames.has('Tham Lang');
      if (!isNhatNguyetSuuMui && !isLiemThamTyHoi) {
        out.push({
          term: 'Hóa Kỵ',
          section: '8.19',
          palace: 'Quan Lộc',
          condition: `Hóa Kỵ cư trực tiếp tại ${palace.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
          placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
          flipConditionVi: `Điều kiện làm đổi lời luận: nếu Hóa Kỵ đóng tại Sửu/Mùi cùng Thái Dương và Thái Âm đồng cung thì nguồn đổi hẳn sang cách đọc thuận (mục 8.19 và 3.26); nếu đóng tại Tỵ/Hợi cùng Liêm Trinh – Tham Lang thì nguồn xét tác dụng chế giảm (mục 3.26); ngoài ra, nếu cung gặp Tuần hoặc Triệt, Hóa Kỵ chỉ đến từ cung đối chiếu, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.`,
          practicalCueVi: `Với Hóa Kỵ tại Quan Lộc ${palace.branchVi}, khi làm việc nhóm hoặc chốt trách nhiệm nên ghi rõ phạm vi và mốc bàn giao để hạn chế hiểu lầm lặp lại.`,
          meaning: `Nguồn lưu ý Hóa Kỵ tại Quan Lộc dễ đi cùng phiền lòng hoặc trắc trở trong đường nghề.${dacNote} Một yếu tố đơn lẻ không quyết định toàn bộ sự nghiệp.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.19; đối chiếu mục 3.26.',
        });
      }
    }
  }

  // Condition Family 4: Direct major-star pairs in Quan Lộc from reviewed shared/pairReadings.ts
  // Exclude Liêm Trinh–Thất Sát (8.2) because it is already rendered by reviewedTopicContext card.
  if (career && clear && !palace.voChinhDieu && majors.length === 2) {
    const pair = matchDirectPairReading(palace, 'Quan Lộc');
    if (pair && !(pair[1] === 'Liêm Trinh' && pair[2] === 'Thất Sát')) {
      const [, first, second, , section, reading] = pair;
      out.push({
        term: `${first} – ${second}`,
        section,
        palace: 'Quan Lộc',
        condition: `${first} và ${second} đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, [first, second]),
        flipConditionVi: buildFlipCondition(`chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${palace.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`),
        meaning: `${reading} Đây là cách đọc theo tổ hợp tại cung Quan Lộc, không dự báo chắc chắn kết quả nghề nghiệp.`,
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}.`,
      });
    }
  }

  return out;
}

/** Surface the individually reviewed, palace-specific Career & Relationship conditions. */
export function careerRelationshipSourceReadings(bundle: WebFullBundle): GroundedReadingNote[] {
  const sheet = bundle.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') {
    return [];
  }

  const palaceByName = (name: string) => sheet.palacesByBranch.find((p) => p.palaceName === name);
  const results: GroundedReadingNote[] = [];
  const seen = new Set<string>();
  const pushUnique = (note: GroundedReadingNote) => {
    const key = `${note.palace}|${note.section}|${note.term}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(note);
    }
  };

  // 1. Wired reviewed glossary rules (preserving exact section/condition/meaning/source for existing tests)
  const selectedGlossary = [
    { term: 'Thiên Đồng', section: '8.3', palace: 'Quan Lộc' },
    { term: 'Thiên Lương', section: '8.12', palace: 'Quan Lộc' },
    { term: 'Thất Sát', section: '8.13', palace: 'Quan Lộc' },
    { term: 'Văn Xương', section: '8.15', palace: 'Quan Lộc' },
    { term: 'Lộc Tồn', section: '8.18', palace: 'Quan Lộc' },
    { term: 'Thiên Mã', section: '8.22', palace: 'Quan Lộc' },
    { term: 'Bạch Hổ', section: '8.39', palace: 'Quan Lộc' },
    { term: 'Thiên Đồng', section: '14.3', palace: 'Phu Thê' },
    { term: 'Thái Âm', section: '14.8', palace: 'Phu Thê' },
    { term: 'Thất Sát', section: '14.13', palace: 'Phu Thê' },
    { term: 'Văn Xương', section: '14.16', palace: 'Phu Thê' },
    { term: 'Lộc Tồn', section: '14.23', palace: 'Phu Thê' },
    { term: 'Thiên Mã', section: '14.24', palace: 'Phu Thê' },
    { term: 'Thái Tuế', section: '14.25', palace: 'Phu Thê' },
    { term: 'Phục Binh', section: '14.26', palace: 'Phu Thê' },
    { term: 'Ân Quang', section: '14.28', palace: 'Phu Thê' },
  ] as const;

  for (const { term, section, palace: palaceName } of selectedGlossary) {
    const palace = palaceByName(palaceName);
    if (!palace) continue;
    const focusStars =
      section === '8.15' || section === '14.16'
        ? ['Văn Xương', 'Văn Khúc']
        : section === '8.39'
          ? ['Bạch Hổ', 'Tấu Thư']
          : section === '14.28'
            ? ['Ân Quang', 'Thiên Quý']
            : [term];
    for (const note of focusPalaceNotes(bundle, term)) {
      const matchesSection =
        note.palace === palaceName &&
        (note.source.includes(`mục ${section}.`) || note.source.includes(`và ${section}.`));
      if (!matchesSection) continue;
      const extra = flipAndCueForGlossaryNote(section, palace);
      pushUnique({
        ...note,
        term,
        section,
        placementVi: describePalacePlacement(palace, focusStars),
        ...extra,
      });
    }
  }

  // 2. Hóa Kỵ glossary rules (8.19 Nhật–Nguyệt–Kỵ Sửu/Mùi and 14.22 Phu Thê), guarded by !tuanTrung && !trietLo
  for (const note of hoaKyPalaceNotes(bundle)) {
    const palace = palaceByName(note.palace);
    if (!palace || palace.tuanTrung || palace.trietLo) continue;
    const section = note.palace === 'Quan Lộc' ? '8.19' : '14.22';
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    const flipConditionVi = section === '8.19'
      ? 'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; ở chi khác hoặc thiếu một trong hai sao, mục 8.19 chuyển sang lưu ý phiền lòng và trắc trở; đồng thời nếu cung gặp Tuần hoặc Triệt, sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên nhánh này.'
      : `Điều kiện làm đổi lời luận: một sao Hóa Kỵ riêng không quyết định kết cục quan hệ; tại chi ${palace.branchVi}${isDac ? ' (mục 3.26 xếp Đắc địa)' : ''}, lời luận còn thay đổi mạnh theo chính tinh đồng cung, Tuần/Triệt và các sao hội hợp; không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.`;
    pushUnique({
      ...note,
      term: 'Hóa Kỵ',
      section,
      placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
      flipConditionVi,
    });
  }

  // 3. Expanded reviewed Focus Stars (Thiên Tướng, Thất Sát, Hóa Kỵ general Quan Lộc) & Quan Lộc pairs
  for (const palaceName of ['Quan Lộc', 'Phu Thê'] as const) {
    const palace = palaceByName(palaceName);
    if (!palace) continue;
    for (const note of focusStarExtraNotes(palace)) {
      pushUnique(note);
    }
  }

  return results;
}
