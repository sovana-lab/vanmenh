import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
} from './groundedNote';

const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);

export interface WealthSourceReading {
  palace: string;
  star: string;
  section: string;
  reading: string;
  source: string;
  placementVi: string;
  flipConditionVi: string;
}

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  return [...palace.majorStars, ...palace.minorStars].some((s) => s.name === name);
}

function isPalaceClear(palace: WebPalaceViewModel): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    ![...palace.majorStars, ...palace.minorStars].some(
      (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
    );
}

/** Reviewed placements use only stars resident in the named palace. */
export function wealthSourceReadings(bundle: WebFullBundle): WealthSourceReading[] {
  const sheet = bundle.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') {
    return [];
  }

  const out: WealthSourceReading[] = [];
  const seen = new Set<string>();
  const push = (entry: WealthSourceReading) => {
    const key = `${entry.palace}|${entry.section}|${entry.star}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(entry);
    }
  };

  const taiBach = sheet.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch');
  const dienTrach = sheet.palacesByBranch.find((p) => p.palaceName === 'Điền Trạch');

  // 1. Preserved baseline minor-star rules (II.7.22 Lộc Tồn Điền Trạch, II.12.24 Thiên Mã Tài Bạch)
  const baselineRules = [
    {
      palace: dienTrach,
      palaceName: 'Điền Trạch',
      star: 'Lộc Tồn',
      section: '7.22',
      reading: 'Về nhà đất, cách đọc này chú ý phần tự gây dựng nhiều hơn phần được thừa kế.',
      flip: 'chỉ xét khi Lộc Tồn cư trực tiếp tại Điền Trạch và sạch Tuần/Triệt/Kình Dương/Hóa Kỵ',
    },
    {
      palace: taiBach,
      palaceName: 'Tài Bạch',
      star: 'Thiên Mã',
      section: '12.24',
      reading: 'Về tiền bạc, cách đọc này liên hệ việc tạo thu nhập với phương xa; điều đó không bảo đảm thu nhập.',
      flip: 'chỉ xét khi Thiên Mã cư trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình Dương/Hóa Kỵ; đổi chủ đề nếu ở Quan Lộc hay Phu Thê',
    },
  ] as const;

  for (const rule of baselineRules) {
    const p = rule.palace;
    if (!p || !isPalaceClear(p) || !p.minorStars.some((s) => s.name === rule.star)) continue;
    push({
      palace: rule.palaceName,
      star: rule.star,
      section: rule.section,
      reading: rule.reading,
      source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}: ${rule.star} cư ${rule.palaceName}. Đây là diễn ý.`,
      placementVi: describePalacePlacement(p, [rule.star]),
      flipConditionVi: buildFlipCondition(rule.flip),
    });
  }

  // 2. Preserved joint Tuần + Triệt rule on Điền Trạch (II.7.33 — STRICTLY BOTH together)
  if (dienTrach?.tuanTrung && dienTrach.trietLo) {
    push({
      palace: 'Điền Trạch',
      star: 'Tuần và Triệt',
      section: '7.33',
      reading: 'Ở Điền Trạch, cách đọc này nhấn vào phần chỗ ở tự gây dựng, không mặc định có sẵn nền nhà đất từ gia đình. Đây không phải dự đoán sở hữu nhà đất.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.33: Tuần và Triệt cùng án Điền Trạch. Đây là diễn ý.',
      placementVi: `Cung Điền Trạch tại chi ${dienTrach.branchVi}: có cả Tuần Trung và Triệt Lộ cùng án ngữ.`,
      flipConditionVi: 'Điều kiện làm đổi lời luận: mục 7.33 chỉ áp dụng khi đồng thời có cả Tuần Trung và Triệt Lộ tại Điền Trạch; nếu chỉ có một trong hai (mục 7.32), thiếu giờ sinh hoặc đổi phái thì không áp dụng nhánh này.',
    });
  }

  // 3. Tài Bạch verified focus stars (II.12.29 Đẩu Quân, II.12.11 Thiên Tướng, II.12.13 Thất Sát, II.12.23 Hóa Kỵ & pairReadings)
  if (taiBach) {
    const majors = taiBach.majorStars;
    const majorNames = new Set(majors.map((s) => s.name));
    const clear = isPalaceClear(taiBach);

    // II.12.29 Đẩu Quân Tài Bạch ("Giữ của vững bền") — direct resident, guarded
    if (clear && taiBach.minorStars.some((s) => s.name === 'Đẩu Quân')) {
      push({
        palace: 'Tài Bạch',
        star: 'Đẩu Quân',
        section: '12.29',
        reading: 'Về quản lý tiền bạc, nguồn ghi nhận khuynh hướng giữ của chặt chẽ và có kỷ luật chi tiêu khi cung Tài Bạch không bị phá cách. Đây là nét tham khảo theo một phụ tinh, không bảo đảm tích lũy hay giàu có.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.29: Đẩu Quân cư trực tiếp Tài Bạch. Đây là diễn ý.',
        placementVi: describePalacePlacement(taiBach, ['Đẩu Quân']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Đẩu Quân cư trực tiếp tại Tài Bạch (không suy sang Điền Trạch mục 7.31 vốn thiếu định lượng sao); dễ đổi chiều nếu gặp Song Hao, sát tinh, Tuần hoặc Triệt'),
      });
    }

    if (clear && !taiBach.voChinhDieu) {
      // II.12.11 Thiên Tướng
      if (majors.length === 1 && majors[0]?.name === 'Thiên Tướng') {
        const br = formatBrightnessVi(majors[0].brightness);
        if (['Tỵ', 'Hợi', 'Sửu', 'Mùi'].includes(taiBach.branchVi) && br === 'Đắc') {
          push({
            palace: 'Tài Bạch',
            star: 'Thiên Tướng',
            section: '12.11',
            reading: 'Nguồn mô tả dòng tiền và khả năng tích lũy có nền tảng tương đối vững, thiên về nguồn thu đều và quản lý bài bản. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11; đối chiếu độ Đắc tại mục 3.11. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        } else if (['Mão', 'Dậu'].includes(taiBach.branchVi) && br === 'Hãm') {
          push({
            palace: 'Tài Bạch',
            star: 'Thiên Tướng',
            section: '12.11',
            reading: 'Nguồn nhận xét mức tài chính ở độ trung bình, thiên về nguồn thu từ tay nghề kỹ thuật hoặc công nghệ hơn là nguồn đột biến. Đây là cách đọc tham khảo, không giới hạn thu nhập.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11; đối chiếu độ Hãm tại mục 3.11. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Tỵ/Hợi/Sửu/Mùi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        }
      } else if (majors.length === 2 && majorNames.has('Thiên Tướng')) {
        if (majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(taiBach.branchVi)) {
          push({
            palace: 'Tài Bạch',
            star: 'Liêm Trinh – Thiên Tướng',
            section: '12.11',
            reading: 'Nguồn lưu ý tạo nguồn thu có cơ sở thuận lợi nhưng cần chú ý kỷ luật giữ của bền và kiểm soát khoản chi phát sinh. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11: Liêm Trinh và Thiên Tướng đồng cung Tài Bạch. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với đơn thủ hay cặp Tử–Tướng, Vũ–Tướng'),
          });
        } else if (majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(taiBach.branchVi)) {
          push({
            palace: 'Tài Bạch',
            star: 'Vũ Khúc – Thiên Tướng',
            section: '12.11',
            reading: 'Nguồn ghi nhận việc gây dựng nguồn thu có thuận lợi và dễ gặp người hỗ trợ khi giữ cách làm rõ ràng. Đây là diễn ý tham khảo, không bảo đảm tài sản.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11: Vũ Khúc và Thiên Tướng đồng cung Tài Bạch. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; khác với đơn thủ hay cặp Tử–Tướng, Liêm–Tướng'),
          });
        }
      }

      // II.12.13 Thất Sát (Tử–Sát 12.1 & Liêm–Sát 12.2 handled via pairReadings below)
      if (majors.length === 1 && majors[0]?.name === 'Thất Sát') {
        const br = formatBrightnessVi(majors[0].brightness);
        if (['Dần', 'Thân'].includes(taiBach.branchVi) && br === 'Miếu') {
          push({
            palace: 'Tài Bạch',
            star: 'Thất Sát',
            section: '12.13',
            reading: 'Nguồn nêu nhịp tài chính có xu hướng trước ít sau tăng, càng có kinh nghiệm thực chiến càng dễ xây nền vững hơn. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13; đối chiếu độ Miếu tại mục 3.13. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        } else if (['Tý', 'Ngọ'].includes(taiBach.branchVi) && br === 'Miếu') {
          push({
            palace: 'Tài Bạch',
            star: 'Thất Sát',
            section: '12.13',
            reading: 'Nguồn lưu ý dòng tiền dễ tụ tán thất thường, có thể xuất hiện khoản thu bất ngờ nhưng cần kế hoạch giữ quỹ dự phòng. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13; đối chiếu độ Miếu tại mục 3.13. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        } else if (['Thìn', 'Tuất'].includes(taiBach.branchVi) && br === 'Hãm') {
          push({
            palace: 'Tài Bạch',
            star: 'Thất Sát',
            section: '12.13',
            reading: 'Nguồn lưu ý dễ chịu áp lực thiếu hụt hoặc dòng tiền căng thẳng nếu thiếu kế hoạch tích lũy và giới hạn rủi ro. Đây là cảnh báo có điều kiện, không ấn định tình trạng tài chính.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13; đối chiếu độ Hãm tại mục 3.13. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) khác hẳn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        }
      } else if (majors.length === 2 && majorNames.has('Thất Sát') && majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(taiBach.branchVi)) {
        push({
          palace: 'Tài Bạch',
          star: 'Vũ Khúc – Thất Sát',
          section: '12.13',
          reading: 'Nguồn mô tả khuynh hướng tự lập gây dựng tài chính, giai đoạn đầu dễ vất vả nhưng về sau dần ổn hơn khi vào guồng. Đây là diễn ý tham khảo.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13: Vũ Khúc và Thất Sát đồng cung Tài Bạch. Đây là diễn ý.',
          placementVi: describePalacePlacement(taiBach, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát'),
        });
      }

      // Reviewed pairReadings for Tài Bạch (9 pairs, zero duplication)
      if (majors.length === 2) {
        const pair = matchDirectPairReading(taiBach, 'Tài Bạch');
        if (pair) {
          const [, first, second, , section, reading] = pair;
          push({
            palace: 'Tài Bạch',
            star: `${first} – ${second}`,
            section,
            reading: `${reading} Đây là diễn ý theo tổ hợp tại cung Tài Bạch, không bảo đảm kết quả tài chính.`,
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}: ${first} và ${second} đồng cung Tài Bạch. Đây là diễn ý.`,
            placementVi: describePalacePlacement(taiBach, [first, second]),
            flipConditionVi: buildFlipCondition(`chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${taiBach.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`),
          });
        }
      }
    }

    // II.12.23 Hóa Kỵ Tài Bạch ("Tán tài"), guarded by !tuanTrung && !trietLo & excluding II.3.26 exceptions
    const tbResidents = [...taiBach.majorStars, ...taiBach.minorStars];
    const tbKy = tbResidents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (tbKy && !taiBach.tuanTrung && !taiBach.trietLo) {
      const isNhatNguyetSuuMui = ['Sửu', 'Mùi'].includes(taiBach.branchVi) && majorNames.has('Thái Dương') && majorNames.has('Thái Âm');
      const isLiemThamTyHoi = ['Tỵ', 'Hợi'].includes(taiBach.branchVi) && majorNames.has('Liêm Trinh') && majorNames.has('Tham Lang');
      if (!isNhatNguyetSuuMui && !isLiemThamTyHoi) {
        const dacNote = HOA_KY_DAC_BRANCHES.has(taiBach.branchVi)
          ? ` Tại chi ${taiBach.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa nên mức thất thoát đỡ gắt hơn các chi khác.`
          : '';
        const disputeNote = hasResident(taiBach, 'Thái Tuế') && hasResident(taiBach, 'Đà La')
          ? ' Khi hội thêm Thái Tuế và Đà La (mục 12.50), nguồn lưu ý thêm nguy cơ tranh chấp tiền bạc cần giấy tờ minh bạch.'
          : '';
        push({
          palace: 'Tài Bạch',
          star: 'Hóa Kỵ',
          section: '12.23',
          reading: `Nguồn lưu ý Hóa Kỵ tại Tài Bạch dễ đi cùng tình trạng hao tán hoặc thất thoát dòng tiền nếu quản lý lỏng tay.${dacNote}${disputeNote} Đây là điểm cần rà soát kỷ luật chi tiêu, không ấn định thua lỗ.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.23; đối chiếu mục 3.26. Đây là diễn ý.',
          placementVi: describePalacePlacement(taiBach, ['Hóa Kỵ']),
          flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đồng cung Thái Dương – Thái Âm tại Sửu/Mùi hoặc Liêm Trinh – Tham Lang tại Tỵ/Hợi thì nguồn xét cơ chế chế hóa riêng (mục 3.26); tại Điền Trạch (mục 7.25) Hóa Kỵ lại đổi hẳn sang ý giữ nhà đất bền vững; ngoài ra, nếu cung gặp Tuần hoặc Triệt, sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái thì không áp dụng.',
        });
      }
    }
  }

  // 4. Điền Trạch verified focus stars (II.7.10 Thiên Tướng, II.7.2/7.4 pairs, II.7.13 Thất Sát, II.7.25 Hóa Kỵ positive; II.7.31 Đẩu Quân stays BLOCKED!)
  if (dienTrach) {
    const majors = dienTrach.majorStars;
    const majorNames = new Set(majors.map((s) => s.name));
    const clear = isPalaceClear(dienTrach);

    if (clear && !dienTrach.voChinhDieu) {
      // II.7.10 Thiên Tướng (solo Đắc, solo Hãm; Tử–Tướng 7.10 handled via pairReadings below)
      if (majors.length === 1 && majors[0]?.name === 'Thiên Tướng') {
        const br = formatBrightnessVi(majors[0].brightness);
        if (['Sửu', 'Mùi', 'Tỵ', 'Hợi'].includes(dienTrach.branchVi) && br === 'Đắc') {
          push({
            palace: 'Điền Trạch',
            star: 'Thiên Tướng',
            section: '7.10',
            reading: 'Nguồn ghi nhận nền tảng nhà đất và chỗ ở có cơ sở ổn định, dễ từng bước giữ gìn và mở rộng không gian sống. Đây là diễn ý tham khảo, không bảo đảm sở hữu tài sản.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.10; đối chiếu độ Đắc tại mục 3.11. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Sửu/Mùi/Tỵ/Hợi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi (7.10), Liêm Trinh (7.2), Vũ Khúc (7.4)'),
          });
        } else if (['Mão', 'Dậu'].includes(dienTrach.branchVi) && br === 'Hãm') {
          push({
            palace: 'Điền Trạch',
            star: 'Thiên Tướng',
            section: '7.10',
            reading: 'Nguồn lưu ý phần nền tảng nhà đất từ gia đình có thể khó giữ nguyên trạng, thiên về tự gây dựng chỗ ở riêng về sau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.10; đối chiếu độ Hãm tại mục 3.11. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Sửu/Mùi/Tỵ/Hợi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        }
      } else if (majors.length === 2 && majorNames.has('Thiên Tướng')) {
        // Per Tân Biên verification: Liêm–Tướng Tý/Ngọ is in II.7.2 (L9191), Vũ–Tướng Dần/Thân is in II.7.4 (L9247–9249) — NEVER cite 7.10!
        if (majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(dienTrach.branchVi)) {
          push({
            palace: 'Điền Trạch',
            star: 'Liêm Trinh – Thiên Tướng',
            section: '7.2',
            reading: 'Nguồn nêu quá trình gây dựng chỗ ở có xu hướng giai đoạn đầu còn mỏng, về sau mới tích lũy dần thêm. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.2: Liêm Trinh và Thiên Tướng đồng cung Điền Trạch. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ (mục 7.2, tách riêng với mục 7.10); đổi hướng nếu tách đơn thủ hoặc gặp Tuần/Triệt/Kình/Kỵ'),
          });
        } else if (majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(dienTrach.branchVi)) {
          push({
            palace: 'Điền Trạch',
            star: 'Vũ Khúc – Thiên Tướng',
            section: '7.4',
            reading: 'Nguồn mô tả giai đoạn đầu chuyện mua bán hoặc đổi nơi ở dễ có nhịp thất thường, về sau ổn định dần hơn. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.4: Vũ Khúc và Thiên Tướng đồng cung Điền Trạch. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân (mục 7.4, tách riêng với mục 7.10); đổi hướng nếu tách đơn thủ hoặc gặp Tuần/Triệt/Kình/Kỵ'),
          });
        }
      }

      // II.7.13 Thất Sát (Tử–Sát 7.1 & Liêm–Sát 7.2 handled via pairReadings below)
      if (majors.length === 1 && majors[0]?.name === 'Thất Sát') {
        const br = formatBrightnessVi(majors[0].brightness);
        if (['Dần', 'Thân'].includes(dienTrach.branchVi) && br === 'Miếu') {
          push({
            palace: 'Điền Trạch',
            star: 'Thất Sát',
            section: '7.13',
            reading: 'Nguồn nhấn vào xu hướng tự gây dựng chỗ ở bằng sức mình thay vì dựa vào nền tảng sẵn có. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13; đối chiếu độ Miếu tại mục 3.13. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        } else if (['Tý', 'Ngọ'].includes(dienTrach.branchVi) && br === 'Miếu') {
          push({
            palace: 'Điền Trạch',
            star: 'Thất Sát',
            section: '7.13',
            reading: 'Nguồn nêu chuyện đổi chỗ ở hoặc giao dịch nhà đất dễ trải qua nhịp thất thường rồi tự dựng nền ổn định hơn về sau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13; đối chiếu độ Miếu tại mục 3.13. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        } else if (['Thìn', 'Tuất'].includes(dienTrach.branchVi) && br === 'Hãm') {
          push({
            palace: 'Điền Trạch',
            star: 'Thất Sát',
            section: '7.13',
            reading: 'Nguồn lưu ý việc giữ ổn định nhà đất gặp nhiều biến động và cần thận trọng pháp lý, tài chính trước khi cam kết mua bán lớn. Không dùng câu sách để suy diễn biến cố hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13; đối chiếu độ Hãm tại mục 3.13. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) khác hẳn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
          });
        }
      } else if (majors.length === 2 && majorNames.has('Thất Sát') && majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(dienTrach.branchVi)) {
        push({
          palace: 'Điền Trạch',
          star: 'Vũ Khúc – Thất Sát',
          section: '7.13',
          reading: 'Nguồn nêu giai đoạn đầu khó tích lũy nhà đất sớm, thiên về tự lo nơi ở từng bước theo thực lực. Đây là diễn ý tham khảo.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13: Vũ Khúc và Thất Sát đồng cung Điền Trạch. Đây là diễn ý.',
          placementVi: describePalacePlacement(dienTrach, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát'),
        });
      }

      // Reviewed pairReadings for Điền Trạch (9 pairs, zero duplication)
      if (majors.length === 2) {
        const pair = matchDirectPairReading(dienTrach, 'Điền Trạch');
        if (pair) {
          const [, first, second, , section, reading] = pair;
          push({
            palace: 'Điền Trạch',
            star: `${first} – ${second}`,
            section,
            reading: `${reading} Đây là diễn ý theo tổ hợp tại cung Điền Trạch, không dự đoán sở hữu nhà đất.`,
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}: ${first} và ${second} đồng cung Điền Trạch. Đây là diễn ý.`,
            placementVi: describePalacePlacement(dienTrach, [first, second]),
            flipConditionVi: buildFlipCondition(`chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${dienTrach.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`),
          });
        }
      }
    }

    // II.7.25 Hóa Kỵ Điền Trạch — POSITIVE polarity ("Nhà đất bền vững", x-ref II.3.26)
    const dtResidents = [...dienTrach.majorStars, ...dienTrach.minorStars];
    const dtKy = dtResidents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (dtKy && !dienTrach.tuanTrung && !dienTrach.trietLo && !hasResident(dienTrach, 'Kình Dương')) {
      push({
        palace: 'Điền Trạch',
        star: 'Hóa Kỵ',
        section: '7.25',
        reading: 'Khác với cách đọc ở Tài Bạch hay Quan Lộc, nguồn xếp Hóa Kỵ cư trực tiếp tại Điền Trạch theo hướng giữ nhà đất bền vững, ít muốn xáo trộn chỗ ở. Đây là diễn ý tham khảo theo một sao, không bảo đảm sở hữu tài sản.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.25; đối chiếu mục 3.26. Đây là diễn ý.',
        placementVi: describePalacePlacement(dienTrach, ['Hóa Kỵ']),
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Điền Trạch gặp Tuần Trung hoặc Triệt Lộ (mục 7.32) hay Kình Dương và các sát tinh đồng cung thì chiều bền vững này đổi hẳn nên quy tắc bị chặn; khác hẳn với Hóa Kỵ ở Tài Bạch (mục 12.23) hay Quan Lộc (mục 8.19); không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.',
      });
    }
  }

  return out;
}
