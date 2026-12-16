import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import { extractWave3BanThanRules, toWebGroundedNote } from '../../../../../shared/tanBienWave3Rules';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
  type GroundedReadingNote,
} from './groundedNote';

const BRIGHT = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const DIM = new Set(['H', 'Hãm', 'Hãm địa']);
const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
const PATTERN_SAT_BLOCKERS = [
  'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ',
] as const;

function stripTrailingPeriod(text: string): string {
  return text.replace(/\.$/, '');
}

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  if (palace.trangSinhLabel === name) return true;
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === name || s.sihuaTransform === name,
  );
}

function isPatternClear(
  palace: WebPalaceViewModel,
  extraBlockers: readonly string[] = [],
  excludeSat: readonly string[] = [],
): boolean {
  if (palace.tuanTrung || palace.trietLo) return false;
  for (const s of PATTERN_SAT_BLOCKERS) {
    if (!excludeSat.includes(s) && hasResident(palace, s)) return false;
  }
  return !extraBlockers.some((b) => hasResident(palace, b));
}

function hasMajor(palace: WebPalaceViewModel, name: string): boolean {
  return !palace.voChinhDieu && palace.majorStars.some((s) => s.name === name);
}

function hasBrightMajor(palace: WebPalaceViewModel, name: string): boolean {
  return !palace.voChinhDieu && palace.majorStars.some((s) => s.name === name && BRIGHT.has(s.brightness ?? ''));
}

function evaluateMenhPhanCuc(
  palaces: readonly WebPalaceViewModel[],
  menh: WebPalaceViewModel,
  than: WebPalaceViewModel | undefined,
  push: (note: GroundedReadingNote) => void,
): void {
  const byIdx = (idx: number) => palaces.find((p) => p.branchIndex === ((idx % 12) + 12) % 12);
  const idx = menh.branchIndex;
  const tamHop = [(idx + 4) % 12, (idx + 8) % 12];
  const oppIdx = (idx + 6) % 12;
  const tamHopAndOpp = [...tamHop, oppIdx];
  const tamPhuongTuChinh = [idx, ...tamHopAndOpp];
  const aspectHasMajor = (indices: readonly number[], starName: string) =>
    indices.some((i) => {
      const p = byIdx(i);
      return p ? hasMajor(p, starName) : false;
    });

  // II.19.1.3 Kim Sán Quang Huy (Mệnh tại Ngọ, Thái Dương đơn thủ Miếu địa)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Ngọ' &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Thái Dương' &&
    formatBrightnessVi(menh.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    push({
      term: 'Cách Kim Sán Quang Huy',
      section: '19.1.3',
      palace: 'Mệnh',
      condition: 'Mệnh an tại Ngọ có Thái Dương đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt',
      placementVi: describePalacePlacement(menh, ['Thái Dương']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thái Dương đơn thủ Miếu địa tại Ngọ; khác hẳn các chi khác (nhất là Tý Hãm) hoặc khi gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình'),
      practicalCueVi: 'Tận dụng sự minh bạch, tinh thần dẫn dắt và tính nhất quán để xây dựng uy tín cùng nguồn lực bền vững.',
      meaning: 'Cách Phú cục Kim Sán Quang Huy tại Mệnh (Ngọ, Thái Dương đơn thủ Miếu địa): nguồn ghi nhận khí chất quang minh, dễ tạo dựng uy tín và tích lũy nền tảng tài chính vững vàng. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức giàu sang.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.3 (L14482–14483); đối chiếu độ Miếu tại mục 3.5.',
    });
  }

  // II.19.1.5 Nhật, Nguyệt Chiếu Bích (Mệnh VCD tại Sửu/Mùi có Nhật–Nguyệt đối cung xung chiếu)
  if (
    menh.voChinhDieu &&
    menh.majorStars.length === 0 &&
    ['Sửu', 'Mùi'].includes(menh.branchVi) &&
    isPatternClear(menh)
  ) {
    const opp = byIdx(oppIdx);
    if (opp && !opp.voChinhDieu && opp.majorStars.length === 2 && hasMajor(opp, 'Thái Dương') && hasMajor(opp, 'Thái Âm')) {
      push({
        term: 'Cách Nhật, Nguyệt Chiếu Bích',
        section: '19.1.5',
        palace: 'Mệnh',
        condition: `Mệnh (Vô Chính Diệu) tại ${menh.branchVi} được Thái Dương – Thái Âm đồng cung tại đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu`,
        placementVi: `Cung Mệnh (${menh.branchVi}, Vô Chính Diệu) có Thái Dương và Thái Âm đồng cung tại đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu`,
        flipConditionVi: buildFlipCondition('chỉ áp dụng cho cung Vô Chính Diệu tại Sửu/Mùi có Nhật–Nguyệt đồng cung thực sự xung chiếu từ đối cung (không nâng sao mượn thành sao cư trực tiếp); bị chặn nếu gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ'),
        practicalCueVi: 'Xây nền tảng vững từng bước và tận dụng góc nhìn cân bằng từ môi trường bên ngoài khi quyết định tài chính lớn.',
        meaning: 'Cách Phú cục Nhật, Nguyệt Chiếu Bích tại Mệnh Vô Chính Diệu: nguồn ghi nhận thế xung chiếu sáng rõ, thuận cho việc tích lũy lâu dài và giữ nền ổn định. Đây là diễn ý theo thế xung chiếu, không bảo đảm sở hữu tài sản.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.5 (L14488–14491).',
      });
    }
  }

  // II.19.2.2 Tử Phủ Triều Viên (Tử Vi sáng tọa thủ + Phủ chiếu, hoặc Phủ sáng tọa thủ + Tử chiếu; không tính đồng cung)
  if (!menh.voChinhDieu && isPatternClear(menh)) {
    const tuLead = hasBrightMajor(menh, 'Tử Vi') && !hasMajor(menh, 'Thiên Phủ') && aspectHasMajor(tamHopAndOpp, 'Thiên Phủ');
    const phuLead = hasBrightMajor(menh, 'Thiên Phủ') && !hasMajor(menh, 'Tử Vi') && aspectHasMajor(tamHopAndOpp, 'Tử Vi');
    if (tuLead || phuLead) {
      const leadStar = tuLead ? 'Tử Vi' : 'Thiên Phủ';
      const aspectStar = tuLead ? 'Thiên Phủ' : 'Tử Vi';
      push({
        term: 'Cách Tử Phủ Triều Viên',
        section: '19.2.2',
        palace: 'Mệnh',
        condition: `Mệnh có ${leadStar} sáng tọa thủ trực tiếp và có ${aspectStar} hội chiếu (tam hợp/xung chiếu), sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [leadStar]))}; có ${aspectStar} hội chiếu.`,
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Tử Vi hoặc Thiên Phủ ở vị trí sáng (Miếu/Vượng/Đắc, loại Tử Vi Bình ở Tý/Hợi) cư trực tiếp và sao còn lại chiếu từ tam hợp/xung chiếu; khác với đồng cung Tử–Phủ tại Dần/Thân và bị chặn nếu gặp Tuần/Triệt, sát tinh hoặc sao mượn'),
        practicalCueVi: 'Phát huy năng lực tổ chức, lập kế hoạch bài bản và kết nối tập thể tin cậy để mở rộng tầm ảnh hưởng nghề nghiệp.',
        meaning: 'Cách Quý cục Tử Phủ Triều Viên tại Mệnh: nguồn ghi nhận thế hỗ trợ đồng bộ giữa khả năng định hướng và năng lực quản trị, thuận cho việc tạo dựng uy tín và vị thế bền vững. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh chức.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.2 (L14498–14500).',
      });
    }
  }

  // II.19.2.5 Phủ Tướng Triều Viên (Phủ sáng tọa thủ + Tướng tam hợp, hoặc Tướng sáng tọa thủ + Phủ tam hợp)
  if (!menh.voChinhDieu && isPatternClear(menh)) {
    const phuLead = hasBrightMajor(menh, 'Thiên Phủ') && aspectHasMajor(tamHop, 'Thiên Tướng');
    const tuongLead = hasBrightMajor(menh, 'Thiên Tướng') && aspectHasMajor(tamHop, 'Thiên Phủ');
    if (phuLead || tuongLead) {
      const leadStar = phuLead ? 'Thiên Phủ' : 'Thiên Tướng';
      const trineStar = phuLead ? 'Thiên Tướng' : 'Thiên Phủ';
      push({
        term: 'Cách Phủ Tướng Triều Viên',
        section: '19.2.5',
        palace: 'Mệnh',
        condition: `Mệnh có ${leadStar} sáng tọa thủ trực tiếp và có ${trineStar} tam hợp chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [leadStar]))}; có ${trineStar} tam hợp chiếu.`,
        flipConditionVi: buildFlipCondition('Thiên Phủ và Thiên Tướng luôn cách nhau 4 cung ở tam hợp, nhưng chỉ thành cách khi sao tọa thủ Mệnh ở vị trí sáng (Miếu/Vượng/Đắc, loại Thiên Phủ Bình tại Mão/Dậu/Sửu và Thiên Tướng Hãm tại Mão/Dậu) và sạch Tuần/Triệt, Không–Kiếp, sát tinh'),
        practicalCueVi: 'Giữ tác phong chuẩn mực, đáng tin cậy và ưu tiên môi trường đề cao kỷ luật phối hợp.',
        meaning: 'Cách Quý cục Phủ Tướng Triều Viên tại Mệnh: nguồn ghi nhận thế ổn định về uy tín cá nhân, dễ nhận được sự tin cậy trong công việc và quan hệ xã hội. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.5 (L14507–14512).',
      });
    }
  }

  // II.19.2.7 Cự Cơ Mão Dậu (Cự Môn + Thiên Cơ đồng cung Miếu địa tại Mão/Dậu)
  if (
    !menh.voChinhDieu &&
    ['Mão', 'Dậu'].includes(menh.branchVi) &&
    menh.majorStars.length === 2 &&
    hasBrightMajor(menh, 'Cự Môn') &&
    hasBrightMajor(menh, 'Thiên Cơ') &&
    isPatternClear(menh)
  ) {
    push({
      term: 'Cách Cự Cơ Mão Dậu',
      section: '19.2.7',
      palace: 'Mệnh',
      condition: `Mệnh an tại ${menh.branchVi} có Cự Môn và Thiên Cơ đồng cung Miếu địa, sạch sát tinh và Tuần/Triệt`,
      placementVi: describePalacePlacement(menh, ['Cự Môn', 'Thiên Cơ']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Cự Môn và Thiên Cơ đồng cung trực tiếp tại Mão hoặc Dậu (Miếu địa); bị chặn nếu gặp Hóa Kỵ, Kình Dương, sát tinh, Tuần/Triệt hoặc sao mượn'),
      practicalCueVi: 'Tận dụng lợi thế phân tích sắc bén và diễn đạt mạch lạc, đồng thời giữ thái độ điềm tĩnh trong tranh luận chuyên môn.',
      meaning: 'Cách Quý cục Cự Cơ Mão Dậu tại Mệnh: nguồn ghi nhận sự sắc sảo về tư duy, khả năng lập luận và tổ chức công việc thuận cho việc gầy dựng tên tuổi, nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.7 (L14515–14516).',
    });
  }

  // II.19.2.8 Thất Sát Triều Đẩu (Thất Sát đơn thủ Miếu tại Dần/Thân, đối cung Tử–Phủ đồng cung)
  if (
    !menh.voChinhDieu &&
    ['Dần', 'Thân'].includes(menh.branchVi) &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Thất Sát' &&
    formatBrightnessVi(menh.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    const opp = byIdx(oppIdx);
    if (opp && !opp.voChinhDieu && hasMajor(opp, 'Tử Vi') && hasMajor(opp, 'Thiên Phủ')) {
      push({
        term: 'Cách Thất Sát Triều Đẩu',
        section: '19.2.8',
        palace: 'Mệnh',
        condition: `Mệnh tại ${menh.branchVi} có Thất Sát đơn thủ Miếu địa và đối cung ${opp.branchVi} có Tử Vi – Thiên Phủ đồng cung xung chiếu`,
        placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, ['Thất Sát']))}; đối cung ${opp.palaceName} (${opp.branchVi}) có Tử Vi – Thiên Phủ xung chiếu.`,
        flipConditionVi: buildFlipCondition('chỉ áp dụng tại Dần/Thân có Thất Sát đơn thủ Miếu địa đối chiếu Tử–Phủ đồng cung; khác với thế Ngưỡng Đẩu tại Tý/Ngọ (đối cung Vũ–Phủ) và bị chặn nếu gặp Thiên Hình, Tuần/Triệt, sát tinh hoặc Hóa Kỵ'),
        practicalCueVi: 'Hướng sự quyết liệt và bản lĩnh xử lý áp lực vào các mục tiêu dài hơi thay vì dàn trải.',
        meaning: 'Cách Quý cục Thất Sát Triều Đẩu tại Mệnh: nguồn ghi nhận khí chất quyết đoán, có khả năng gánh vác việc lớn và tạo bước tiến vững về uy tín nghề nghiệp. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vụ.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.8 (L14517–14519).',
      });
    }
  }

  // II.19.2.9 Tham Hỏa Tương Phùng (Tham Lang Miếu/Vượng + Hỏa Tinh đồng cung tại Tứ Mộ Thìn/Tuất/Sửu/Mùi)
  if (
    !menh.voChinhDieu &&
    ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(menh.branchVi) &&
    menh.majorStars.some(
      (s) => s.name === 'Tham Lang' && ['Miếu', 'Vượng'].includes(formatBrightnessVi(s.brightness) ?? ''),
    ) &&
    hasResident(menh, 'Hỏa Tinh') &&
    isPatternClear(menh, [], ['Hỏa Tinh'])
  ) {
    push({
      term: 'Cách Tham Hỏa Tương Phùng',
      section: '19.2.9',
      palace: 'Mệnh',
      condition: `Mệnh an tại ${menh.branchVi} (Tứ Mộ) có Tham Lang sáng gặp Hỏa Tinh đồng cung, sạch Tuần/Triệt và sát tinh khác`,
      placementVi: describePalacePlacement(menh, ['Tham Lang', 'Hỏa Tinh']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Tham Lang (Miếu/Vượng) đồng cung trực tiếp Hỏa Tinh tại Tứ Mộ (Thìn/Tuất/Sửu/Mùi); ngoài Tứ Mộ hoặc khi gặp Tuần/Triệt, Kình/Đà, Không/Kiếp, Hóa Kỵ thì không thành cách'),
      practicalCueVi: 'Khi gặp thời cơ tăng tốc, nên đi kèm kế hoạch kiểm soát rủi ro để giữ thành quả bền vững thay vì chỉ bộc phát ngắn hạn.',
      meaning: 'Cách Quý cục Tham Hỏa Tương Phùng tại Mệnh (Tứ Mộ): nguồn ghi nhận động lực bứt phá mạnh mẽ, dễ nắm bắt cơ hội tạo bước ngoặt rõ rệt trong sự nghiệp và tài chính. Đây là diễn ý tham khảo theo cách cục, không bảo đảm kết quả đột biến.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.9 (L14520–14522).',
    });
  }

  // II.19.2.10 Nhật Xuất Phù Tang (Mệnh tại Mão, Thái Dương Vượng tọa thủ)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Mão' &&
    hasBrightMajor(menh, 'Thái Dương') &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    const stars = hasMajor(menh, 'Thiên Lương') ? ['Thái Dương', 'Thiên Lương'] : ['Thái Dương'];
    push({
      term: 'Cách Nhật Xuất Phù Tang',
      section: '19.2.10',
      palace: 'Mệnh',
      condition: 'Mệnh an tại Mão có Thái Dương Vượng địa cư trực tiếp, sạch sát tinh và Tuần/Triệt',
      placementVi: describePalacePlacement(menh, stars),
      flipConditionVi: buildFlipCondition('chỉ áp dụng tại chi Mão có Thái Dương sáng (Vượng địa, thường đồng cung Thiên Lương); đối lập với chi Dậu Hãm địa và bị chặn nếu gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình'),
      practicalCueVi: 'Chủ động khởi xướng các kế hoạch dài hạn ngay từ giai đoạn sớm và duy trì tính minh bạch trong hợp tác.',
      meaning: 'Cách Quý cục Nhật Xuất Phù Tang tại Mệnh (Mão): nguồn ví như ánh dương buổi sớm, ghi nhận đà phát triển sáng rõ về danh tiếng và nền tảng công việc. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.10 (L14523–14524).',
    });
  }

  // II.19.2.11 Nguyệt Lãng Thiên Môn (Mệnh tại Hợi, Thái Âm đơn thủ Miếu địa)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Hợi' &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Thái Âm' &&
    formatBrightnessVi(menh.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    push({
      term: 'Cách Nguyệt Lãng Thiên Môn',
      section: '19.2.11',
      palace: 'Mệnh',
      condition: 'Mệnh an tại Hợi có Thái Âm đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt',
      placementVi: describePalacePlacement(menh, ['Thái Âm']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng tại chi Hợi có Thái Âm đơn thủ Miếu địa; đối lập hoàn toàn với chi Tỵ Hãm địa và bị chặn nếu gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình'),
      practicalCueVi: 'Phát huy sự tinh tế, khả năng quan sát sâu và nhịp tích lũy bền bỉ trong chuyên môn lẫn tài chính.',
      meaning: 'Cách Quý cục Nguyệt Lãng Thiên Môn tại Mệnh (Hợi, Thái Âm đơn thủ Miếu địa): nguồn ghi nhận tư duy sáng rõ, tâm tính ôn hòa mà sâu sắc, thuận cho việc xây dựng uy tín và tích lũy bền vững. Đây là diễn ý tham khảo theo cách cục, không bảo đảm phú quý.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.11 (L14525–14527).',
    });
  }

  // II.19.2.13 Nguyệt Sinh Thương Hải (Mệnh tại Tý, Thái Âm Vượng tọa thủ)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Tý' &&
    hasBrightMajor(menh, 'Thái Âm') &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    const stars = hasMajor(menh, 'Thiên Đồng') ? ['Thái Âm', 'Thiên Đồng'] : ['Thái Âm'];
    push({
      term: 'Cách Nguyệt Sinh Thương Hải',
      section: '19.2.13',
      palace: 'Mệnh',
      condition: 'Mệnh an tại Tý có Thái Âm Vượng địa cư trực tiếp, sạch sát tinh và Tuần/Triệt',
      placementVi: describePalacePlacement(menh, stars),
      flipConditionVi: buildFlipCondition('chỉ áp dụng tại chi Tý có Thái Âm sáng (Vượng địa, thường đồng cung Thiên Đồng); đối lập với chi Ngọ Hãm địa và bị chặn nếu gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình'),
      practicalCueVi: 'Kết hợp sự mềm dẻo, thiện chí với mục tiêu rõ ràng để tạo sức bền dài lâu trong sự nghiệp.',
      meaning: 'Cách Quý cục Nguyệt Sinh Thương Hải tại Mệnh (Tý): nguồn ghi nhận thế sáng trong và hài hòa, thuận cho việc gây dựng uy tín, công việc ổn định và nguồn lực lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm phú quý.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.13 (L14530–14532).',
    });
  }

  // II.19.2.16 Nhật Nguyệt Giáp Mệnh (Sửu Vũ–Tham giáp Tý Âm + Dần Dương; hoặc Mùi Thiên Phủ giáp Ngọ Dương + Thân Âm)
  if (!menh.voChinhDieu && isPatternClear(menh)) {
    const names = new Set(menh.majorStars.map((s) => s.name));
    const suuCase =
      menh.branchVi === 'Sửu' &&
      menh.majorStars.length === 2 &&
      names.has('Vũ Khúc') &&
      names.has('Tham Lang') &&
      (() => {
        const ty = byIdx(0);
        const dan = byIdx(2);
        return Boolean(ty && dan && hasBrightMajor(ty, 'Thái Âm') && hasBrightMajor(dan, 'Thái Dương'));
      })();
    const muiCase =
      menh.branchVi === 'Mùi' &&
      menh.majorStars.length === 1 &&
      names.has('Thiên Phủ') &&
      (() => {
        const ngo = byIdx(6);
        const than = byIdx(8);
        return Boolean(ngo && than && hasBrightMajor(ngo, 'Thái Dương') && hasBrightMajor(than, 'Thái Âm'));
      })();

    if (suuCase || muiCase) {
      const residentNames = suuCase ? ['Vũ Khúc', 'Tham Lang'] : ['Thiên Phủ'];
      const flankText = suuCase ? 'Thái Âm sáng tại Tý và Thái Dương sáng tại Dần giáp cung' : 'Thái Dương sáng tại Ngọ và Thái Âm sáng tại Thân giáp cung';
      push({
        term: 'Cách Nhật Nguyệt Giáp Mệnh',
        section: '19.2.16',
        palace: 'Mệnh',
        condition: `Mệnh tại ${menh.branchVi} (${residentNames.join(' – ')}) có ${flankText}, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, residentNames))}; có ${flankText}.`,
        flipConditionVi: buildFlipCondition('chỉ khớp đúng 2 cấu hình Nhật–Nguyệt đều sáng giáp cung Mệnh (Sửu Vũ–Tham hoặc Mùi Thiên Phủ); loại trừ trường hợp Nhật–Nguyệt Hãm giáp cung (Sửu Thiên Phủ hoặc Mùi Vũ–Tham) và bị chặn nếu gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ'),
        practicalCueVi: 'Trân trọng và nuôi dưỡng mạng lưới hỗ trợ xung quanh song song với việc giữ vững năng lực cốt lõi của bản thân.',
        meaning: 'Cách Quý cục Nhật Nguyệt Giáp Mệnh: nguồn ghi nhận thế nâng đỡ hai bên sáng rõ, thuận cho uy tín, trọng trách và vị thế chuyên môn. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vị.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.16 (L14541–14542; đối chiếu cấu hình mục 19.1.4).',
      });
    }
  }

  // II.19.2.23 Khoa Quyền Lộc Củng (hội đủ cả Hóa Khoa, Hóa Quyền, Hóa Lộc trong tam phương tứ chính của Mệnh)
  if (isPatternClear(menh)) {
    const hasInSanFang = (name: string) =>
      tamPhuongTuChinh.some((i) => {
        const p = byIdx(i);
        return p ? hasResident(p, name) : false;
      });
    if (hasInSanFang('Hóa Khoa') && hasInSanFang('Hóa Quyền') && hasInSanFang('Hóa Lộc')) {
      push({
        term: 'Cách Khoa Quyền Lộc Củng',
        section: '19.2.23',
        palace: 'Mệnh',
        condition: 'Tam phương tứ chính của Mệnh hội đủ cả ba sao Hóa Khoa, Hóa Quyền và Hóa Lộc, sạch sát tinh và Tuần/Triệt',
        placementVi: `Cung Mệnh (${menh.branchVi}) hội đủ Hóa Khoa, Hóa Quyền và Hóa Lộc trong tam phương tứ chính`,
        flipConditionVi: buildFlipCondition('cần hội đủ cả 3 sao Hóa Khoa, Hóa Quyền và Hóa Lộc trong 4 cung tam phương tứ chính của Mệnh; nếu thiếu một trong ba sao hoặc cung Mệnh gặp Tuần/Triệt, Hóa Kỵ, sát tinh thì không thành cách'),
        practicalCueVi: 'Kết hợp đồng bộ tri thức chuyên môn (Khoa), năng lực thực thi (Quyền) và tư duy tạo giá trị (Lộc) trong các dự án dài hạn.',
        meaning: 'Cách Quý cục Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội) tại Mệnh: nguồn ghi nhận sự bổ trợ đồng đều giữa học vấn, năng lực điều hành và cơ hội phát triển nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị hay tài sản.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.23 (L14565–14566).',
      });
    }
  }

  // II.19.2.26 Minh Lộc Ám Lộc (Hóa Lộc tại Mệnh + Lộc Tồn tại cung nhị hợp, hoặc ngược lại; tách biệt Song Lộc đồng cung)
  if (isPatternClear(menh, ['Đại Hao', 'Tiểu Hao'])) {
    const nhiHop = byIdx((13 - idx) % 12);
    if (nhiHop && !nhiHop.tuanTrung && !nhiHop.trietLo) {
      const mHasHoaLoc = hasResident(menh, 'Hóa Lộc');
      const mHasLocTon = hasResident(menh, 'Lộc Tồn');
      const caseA = mHasHoaLoc && !mHasLocTon && hasResident(nhiHop, 'Lộc Tồn');
      const caseB = mHasLocTon && !mHasHoaLoc && hasResident(nhiHop, 'Hóa Lộc');
      if (caseA || caseB) {
        const mStar = caseA ? 'Hóa Lộc' : 'Lộc Tồn';
        const nhStar = caseA ? 'Lộc Tồn' : 'Hóa Lộc';
        push({
          term: 'Cách Minh Lộc Ám Lộc',
          section: '19.2.26',
          palace: 'Mệnh',
          condition: `Mệnh (${menh.branchVi}) có ${mStar} cư trực tiếp và cung nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}`,
          placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [mStar]))}; nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}.`,
          flipConditionVi: buildFlipCondition('chỉ áp dụng cho quan hệ nhị hợp giữa Hóa Lộc và Lộc Tồn (tách riêng với Song Lộc đồng cung); bị chặn nếu thiếu một sao ở cung nhị hợp hoặc gặp Tuần/Triệt, Không–Kiếp, Đại/Tiểu Hao, sát tinh'),
          practicalCueVi: 'Chủ động kết nối nguồn lực công khai với các kênh hợp tác hậu thuẫn thầm lặng để tối ưu hiệu quả dài hạn.',
          meaning: 'Cách Minh Lộc Ám Lộc tại Mệnh: nguồn ghi nhận thế hỗ trợ song song cả phần nổi lẫn phần ngầm, thuận cho việc duy trì dòng nguồn lực và cơ hội phát triển ổn định. Đây là diễn ý tham khảo theo cách cục, không bảo đảm thu nhập.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.26 (L14572–14574).',
        });
      }
    }
  }

  // --- Wave 2B: 14 verified medium II.19 Phân cục patterns (100% engine-reproducible, 0 bi_chan) ---
  const aspectHasStar = (indices: readonly number[], starName: string) =>
    indices.some((i) => {
      const p = byIdx(i);
      return p ? hasResident(p, starName) : false;
    });
  const flankPrev = byIdx(idx - 1);
  const flankNext = byIdx(idx + 1);
  const flanksHavePair = (a: string, b: string, majorOnly = false) => {
    if (!flankPrev || !flankNext) return false;
    const check = (p: WebPalaceViewModel, s: string) => (majorOnly ? hasMajor(p, s) : hasResident(p, s));
    return (check(flankPrev, a) && check(flankNext, b)) || (check(flankPrev, b) && check(flankNext, a));
  };

  // II.19.1.2 Phủ Ấn Củng Thân (Thân có Thiên Phủ và Thiên Tướng tam hợp chiếu, sạch sát tinh & Tuần/Triệt)
  if (than && isPatternClear(than) && !hasMajor(than, 'Thiên Phủ') && !hasMajor(than, 'Thiên Tướng')) {
    const tIdx = than.branchIndex;
    const thanTrines = [(tIdx + 4) % 12, (tIdx + 8) % 12];
    if (aspectHasMajor(thanTrines, 'Thiên Phủ') && aspectHasMajor(thanTrines, 'Thiên Tướng')) {
      push({
        term: 'Cách Phủ Ấn Củng Thân',
        section: '19.1.2',
        palace: 'Thân',
        condition: `Cung Thân (${than.palaceName}, ${than.branchVi}) có Thiên Phủ và Thiên Tướng tam hợp chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `Cung Thân đồng cư ${than.palaceName} (${than.branchVi}): được Thiên Phủ và Thiên Tướng từ hai cung tam hợp chiếu về.`,
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi cung Thân sạch Tuần/Triệt, sát tinh và được cả Thiên Phủ lẫn Thiên Tướng chiếu từ hai cung tam hợp (không tọa thủ trực tiếp ở Thân)'),
        practicalCueVi: 'Về chặng trung vận (từ sau 30 tuổi), ưu tiên xây dựng nền tảng quản trị ổn định và mạng lưới đối tác tin cậy.',
        meaning: 'Cách Phú cục Phủ Ấn Củng Thân tại cung Thân: nguồn ghi nhận thế hậu thuẫn vững vàng từ tam hợp, thuận cho việc củng cố uy tín và tích lũy bền bỉ theo đường dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức tài sản.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.2 (L14480–14481).',
      });
    }
  }

  // II.19.2.3 Phụ Bật Củng Chủ (Tử Vi sáng tọa Mệnh + Tả Phụ và Hữu Bật hội chiếu)
  if (
    !menh.voChinhDieu &&
    hasBrightMajor(menh, 'Tử Vi') &&
    isPatternClear(menh) &&
    aspectHasStar(tamHopAndOpp, 'Tả Phụ') &&
    aspectHasStar(tamHopAndOpp, 'Hữu Bật')
  ) {
    push({
      term: 'Cách Phụ Bật Củng Chủ',
      section: '19.2.3',
      palace: 'Mệnh',
      condition: `Mệnh (${menh.branchVi}) có Tử Vi sáng tọa thủ trực tiếp, được cả Tả Phụ và Hữu Bật hội chiếu, sạch sát tinh và Tuần/Triệt`,
      placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, ['Tử Vi']))}; có Tả Phụ và Hữu Bật hội chiếu.`,
      flipConditionVi: buildFlipCondition('yêu cầu Tử Vi ở vị trí sáng (Miếu/Vượng/Đắc, loại Bình hòa) tọa thủ Mệnh và có đủ cả Tả Phụ lẫn Hữu Bật chiếu từ tam hợp/xung chiếu; chặn khi gặp Tuần/Triệt hoặc sát tinh'),
      practicalCueVi: 'Phát huy năng lực điều phối tập thể, biết ủy quyền rõ ràng để tận dụng đội ngũ hỗ trợ xung quanh.',
      meaning: 'Cách Quý cục Phụ Bật Củng Chủ tại Mệnh: nguồn ghi nhận thế có người trợ lực và đồng hành đắc lực, thuận cho vai trò điều phối và xây dựng uy tín lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vị.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.3 (L14501–14503).',
    });
  }

  // II.19.2.6 Vũ Khúc Thủ Viên (Mệnh tại Mão có Vũ Khúc Đắc tọa thủ, luôn đồng cung Thất Sát)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Mão' &&
    hasBrightMajor(menh, 'Vũ Khúc') &&
    isPatternClear(menh)
  ) {
    push({
      term: 'Cách Vũ Khúc Thủ Viên',
      section: '19.2.6',
      palace: 'Mệnh',
      condition: 'Mệnh an tại Mão có Vũ Khúc (Đắc địa) tọa thủ trực tiếp, sạch sát tinh và Tuần/Triệt',
      placementVi: describePalacePlacement(menh, ['Vũ Khúc']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc cư trực tiếp tại Mệnh chi Mão (tinh bàn Tử Vi Mùi); bị chặn khi gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ'),
      practicalCueVi: 'Dùng tinh thần quyết đoán và thực tế cho mục tiêu dài hạn, đồng thời kiểm soát rủi ro kỹ trước các quyết định lớn.',
      meaning: 'Cách Quý cục Vũ Khúc Thủ Viên tại Mệnh (Mão): nguồn ghi nhận khí chất quyết đoán, năng lực hành động mạnh và thiên hướng tạo dựng vị thế bằng thực lực. Đây là diễn ý tham khảo chừng mực, không bảo đảm danh vị.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.6 (L14513–14514).',
    });
  }

  // II.19.2.17 Lộc Mã Bội Ấn (Thiên Tướng sáng tọa Mệnh + Lộc và Thiên Mã giáp cung)
  if (
    !menh.voChinhDieu &&
    hasBrightMajor(menh, 'Thiên Tướng') &&
    isPatternClear(menh, ['Thiên Hình']) &&
    (flanksHavePair('Lộc Tồn', 'Thiên Mã') || flanksHavePair('Hóa Lộc', 'Thiên Mã'))
  ) {
    const locName = flanksHavePair('Lộc Tồn', 'Thiên Mã') ? 'Lộc Tồn' : 'Hóa Lộc';
    push({
      term: 'Cách Lộc Mã Bội Ấn',
      section: '19.2.17',
      palace: 'Mệnh',
      condition: `Mệnh (${menh.branchVi}) có Thiên Tướng sáng tọa thủ, giáp hai bên bởi ${locName} và Thiên Mã, sạch sát tinh và Tuần/Triệt`,
      placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, ['Thiên Tướng']))}; hai cung giáp có ${locName} và Thiên Mã.`,
      flipConditionVi: buildFlipCondition('yêu cầu Thiên Tướng ở vị trí sáng (Miếu/Vượng/Đắc, loại Hãm tại Mão/Dậu) cư trực tiếp và có Lộc (Lộc Tồn hoặc Hóa Lộc) cùng Thiên Mã giáp hai bên cung; chặn khi gặp Thiên Hình, Tuần/Triệt, sát tinh'),
      practicalCueVi: 'Kết hợp sự chuẩn mực trong quản trị với tư duy mở rộng thị trường hoặc công việc gắn với sự linh hoạt di chuyển.',
      meaning: 'Cách Quý cục Lộc Mã Bội Ấn tại Mệnh: nguồn ghi nhận thế cân bằng giữa uy tín quản trị và dòng cơ hội năng động từ bên ngoài, thuận cho phát triển nghề nghiệp và nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm phú quý.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.17 (L14543–14545).',
    });
  }

  // II.19.2.19 Mã Đầu Đới Kiếm (Mệnh tại Ngọ có Kình Dương + Thiên Hình & Thiên Mã tam phương tứ chính, sạch Tuần/Triệt/Kỵ)
  if (
    menh.branchVi === 'Ngọ' &&
    !menh.tuanTrung &&
    !menh.trietLo &&
    !hasResident(menh, 'Hóa Kỵ') &&
    hasResident(menh, 'Kình Dương') &&
    aspectHasStar(tamPhuongTuChinh, 'Thiên Hình') &&
    aspectHasStar(tamPhuongTuChinh, 'Thiên Mã')
  ) {
    push({
      term: 'Cách Mã Đầu Đới Kiếm',
      section: '19.2.19',
      palace: 'Mệnh',
      condition: 'Mệnh tại Ngọ có Kình Dương cư trực tiếp, hội Thiên Hình và Thiên Mã trong tam phương tứ chính, sạch Tuần/Triệt và Hóa Kỵ',
      placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, ['Kình Dương']))}; tam phương tứ chính hội Thiên Hình và Thiên Mã.`,
      flipConditionVi: buildFlipCondition('chỉ xảy ra khi Mệnh an tại Ngọ có Kình Dương cư trực tiếp đồng thời hội đủ Thiên Hình và Thiên Mã trong tam phương tứ chính; chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ', ['Kình Dương']),
      practicalCueVi: 'Chuyển hóa bản lĩnh quyết liệt và tinh thần xông pha vào các nhiệm vụ đòi hỏi kỷ luật cao, tránh nóng vội trong tranh chấp.',
      meaning: 'Cách Mã Đầu Đới Kiếm tại Mệnh (Ngọ): nguồn mô tả khí chất can trường, dứt khoát và chịu được áp lực lớn khi đảm nhiệm vai trò tiên phong hoặc quản trị kỷ luật. Đây là diễn ý khí chất tham khảo, không suy diễn xung đột hay biến cố.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.19 (L14552–14554).',
    });
  }

  // II.19.2.20 Kình Dương Nhập Mệnh (Mệnh tại Tứ Mộ có Kình Dương Đắc tọa thủ, sạch Tuần/Triệt/Kỵ)
  if (
    ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(menh.branchVi) &&
    !menh.tuanTrung &&
    !menh.trietLo &&
    !hasResident(menh, 'Hóa Kỵ') &&
    hasResident(menh, 'Kình Dương')
  ) {
    push({
      term: 'Cách Kình Dương Nhập Mệnh',
      section: '19.2.20',
      palace: 'Mệnh',
      condition: `Mệnh tại Tứ Mộ (${menh.branchVi}) có Kình Dương (Đắc địa) cư trực tiếp, sạch Tuần/Triệt và Hóa Kỵ`,
      placementVi: describePalacePlacement(menh, ['Kình Dương']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Kình Dương cư trực tiếp Mệnh tại Tứ Mộ (Thìn/Tuất/Sửu/Mùi — chỉ xuất hiện ở năm can Âm); chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ', ['Kình Dương']),
      practicalCueVi: 'Phát huy nghị lực tự thân và sự sắc bén khi xử lý việc khó, đi kèm tiết chế sự cứng rắn trong giao tiếp hằng ngày.',
      meaning: 'Cách Kình Dương Nhập Mệnh tại Tứ Mộ (Đắc địa): nguồn ghi nhận nghị lực mạnh, tinh thần quyết đoán và sức bền vượt trở ngại trong công việc thực chiến. Đây là diễn ý khí chất tham khảo, không suy diễn bạo lực hay biến cố.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.20 (L14555–14557).',
    });
  }

  // II.19.2.21 Tọa Quý Hướng Quý (Khôi tọa Mệnh + Việt chiếu, hoặc Việt tọa Mệnh + Khôi chiếu)
  if (isPatternClear(menh)) {
    const khoiLead = hasResident(menh, 'Thiên Khôi') && aspectHasStar(tamHopAndOpp, 'Thiên Việt');
    const vietLead = hasResident(menh, 'Thiên Việt') && aspectHasStar(tamHopAndOpp, 'Thiên Khôi');
    if (khoiLead || vietLead) {
      const mStar = khoiLead ? 'Thiên Khôi' : 'Thiên Việt';
      const aStar = khoiLead ? 'Thiên Việt' : 'Thiên Khôi';
      push({
        term: 'Cách Tọa Quý Hướng Quý',
        section: '19.2.21',
        palace: 'Mệnh',
        condition: `Mệnh (${menh.branchVi}) có ${mStar} tọa thủ trực tiếp và có ${aStar} hội chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [mStar]))}; có ${aStar} hội chiếu.`,
        flipConditionVi: buildFlipCondition('chỉ xảy ra khi một sao Khôi/Việt cư trực tiếp và sao còn lại chiếu từ tam hợp hoặc đối cung (6/10 can năm); bị chặn khi gặp Tuần/Triệt hoặc sát tinh'),
        practicalCueVi: 'Chủ động giữ chữ tín và mở rộng kết nối học thuật, chuyên môn để tận dụng cơ hội gặp người cố vấn tốt.',
        meaning: 'Cách Quý cục Tọa Quý Hướng Quý tại Mệnh: nguồn ghi nhận khí chất chín chắn, ham học hỏi và dễ gặp người nâng đỡ, chỉ dẫn đúng lúc trên đường học vấn và công việc. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.21 (L14558–14560).',
      });
    }
  }

  // II.19.2.22 Văn Tinh Ám Củng (Xương tọa Mệnh + Khúc chiếu, hoặc Khúc tọa Mệnh + Xương chiếu)
  if (isPatternClear(menh)) {
    const xuongLead = hasResident(menh, 'Văn Xương') && !hasResident(menh, 'Văn Khúc') && aspectHasStar(tamHopAndOpp, 'Văn Khúc');
    const khucLead = hasResident(menh, 'Văn Khúc') && !hasResident(menh, 'Văn Xương') && aspectHasStar(tamHopAndOpp, 'Văn Xương');
    if (xuongLead || khucLead) {
      const mStar = xuongLead ? 'Văn Xương' : 'Văn Khúc';
      const aStar = xuongLead ? 'Văn Khúc' : 'Văn Xương';
      push({
        term: 'Cách Văn Tinh Ám Củng',
        section: '19.2.22',
        palace: 'Mệnh',
        condition: `Mệnh (${menh.branchVi}) có ${mStar} tọa thủ trực tiếp và có ${aStar} hội chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [mStar]))}; có ${aStar} hội chiếu.`,
        flipConditionVi: buildFlipCondition('chỉ xảy ra ở 6/12 giờ sinh khi Văn Xương và Văn Khúc ở thế tam hợp hoặc xung chiếu (không đồng cung); bị chặn khi gặp Tuần/Triệt, Hóa Kỵ hoặc sát tinh'),
        practicalCueVi: 'Tận dụng lợi thế diễn đạt, tư duy mạch lạc và khả năng tiếp thu tri thức để xây dựng chiều sâu chuyên môn.',
        meaning: 'Cách Quý cục Văn Tinh Ám Củng tại Mệnh: nguồn ghi nhận tư duy sáng rõ, có khiếu học thuật, diễn đạt hoặc thẩm mỹ, thuận cho việc xây dựng uy tín bằng tri thức. Đây là diễn ý tham khảo theo cách cục, không bảo đảm khoa bảng.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.22 (L14561–14564).',
      });
    }
  }

  // II.19.2.24 Quyền Lộc Sinh Phùng (Hóa Quyền + Hóa Lộc/Lộc Tồn + Tràng Sinh đồng cung Mệnh)
  if (
    isPatternClear(menh) &&
    hasResident(menh, 'Hóa Quyền') &&
    (hasResident(menh, 'Hóa Lộc') || hasResident(menh, 'Lộc Tồn')) &&
    hasResident(menh, 'Tràng Sinh')
  ) {
    const locStar = hasResident(menh, 'Hóa Lộc') ? 'Hóa Lộc' : 'Lộc Tồn';
    push({
      term: 'Cách Quyền Lộc Sinh Phùng',
      section: '19.2.24',
      palace: 'Mệnh',
      condition: `Mệnh (${menh.branchVi}) đồng cung Hóa Quyền, ${locStar} và Tràng Sinh, sạch sát tinh và Tuần/Triệt`,
      placementVi: describePalacePlacement(menh, ['Hóa Quyền', locStar, 'Tràng Sinh']),
      flipConditionVi: buildFlipCondition('giữ đúng định nghĩa đồng cung 3 sao Hóa Quyền + Lộc (Hóa Lộc/Lộc Tồn) + Tràng Sinh của Tân Biên; thiếu một sao hoặc gặp Tuần/Triệt, sát tinh thì không thành cách'),
      practicalCueVi: 'Kết hợp năng lực chủ động điều phối với tinh thần nuôi dưỡng giá trị bền vững để mở rộng cơ hội dài hạn.',
      meaning: 'Cách Quý cục Quyền Lộc Sinh Phùng tại Mệnh: nguồn ghi nhận sự hội tụ đồng bộ giữa năng lực tự chủ, sức bền phát triển và cơ hội tạo nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị hay tài sản.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.24 (L14567–14568).',
    });
  }

  // II.19.2.25 Khoa Minh Lộc Ám (Hóa Khoa tọa Mệnh + nhị hợp có Lộc Tồn/Hóa Lộc, hoặc ngược lại)
  if (isPatternClear(menh)) {
    const nhiHop = byIdx((13 - idx) % 12);
    if (nhiHop && !nhiHop.tuanTrung && !nhiHop.trietLo) {
      const mHasKhoa = hasResident(menh, 'Hóa Khoa');
      const mHasLoc = hasResident(menh, 'Lộc Tồn') || hasResident(menh, 'Hóa Lộc');
      const nhHasKhoa = hasResident(nhiHop, 'Hóa Khoa');
      const nhHasLoc = hasResident(nhiHop, 'Lộc Tồn') || hasResident(nhiHop, 'Hóa Lộc');
      const caseA = mHasKhoa && !mHasLoc && nhHasLoc;
      const caseB = mHasLoc && !mHasKhoa && nhHasKhoa;
      if (caseA || caseB) {
        const mStar = caseA ? 'Hóa Khoa' : hasResident(menh, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
        const nhStar = caseA ? (hasResident(nhiHop, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc') : 'Hóa Khoa';
        push({
          term: 'Cách Khoa Minh Lộc Ám',
          section: '19.2.25',
          palace: 'Mệnh',
          condition: `Mệnh (${menh.branchVi}) có ${mStar} cư trực tiếp và cung nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}`,
          placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [mStar]))}; nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}.`,
          flipConditionVi: buildFlipCondition('kiểm tra quan hệ nhị hợp (Lục Hợp) giữa Hóa Khoa và Lộc Tồn/Hóa Lộc; bị chặn nếu cung Mệnh hoặc cung nhị hợp gặp Tuần/Triệt, hay Mệnh gặp sát tinh'),
          practicalCueVi: 'Lấy uy tín học thuật, chuyên môn làm mặt nổi và nuôi dưỡng nền tảng tài chính bền vững song hành.',
          meaning: 'Cách Quý cục Khoa Minh Lộc Ám tại Mệnh: nguồn ghi nhận thế danh tiếng chuyên môn đi cùng nguồn lực hậu thuẫn kín đáo, thuận cho sự bền vững lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vị.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.25 (L14569–14571).',
        });
      }
    }
  }

  // II.19.2.27 Tài Ấn Giáp Lộc (Mệnh tại Dần/Thân có Lộc tọa thủ + Vũ Khúc và Thiên Tướng giáp cung)
  if (
    ['Dần', 'Thân'].includes(menh.branchVi) &&
    isPatternClear(menh) &&
    (hasResident(menh, 'Lộc Tồn') || hasResident(menh, 'Hóa Lộc')) &&
    flanksHavePair('Vũ Khúc', 'Thiên Tướng', true)
  ) {
    const locStar = hasResident(menh, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
    push({
      term: 'Cách Tài Ấn Giáp Lộc',
      section: '19.2.27',
      palace: 'Mệnh',
      condition: `Mệnh (${menh.branchVi}) có ${locStar} cư trực tiếp, hai cung giáp có Vũ Khúc và Thiên Tướng, sạch sát tinh và Tuần/Triệt`,
      placementVi: `${stripTrailingPeriod(describePalacePlacement(menh, [locStar]))}; hai cung giáp có Vũ Khúc và Thiên Tướng.`,
      flipConditionVi: buildFlipCondition('chỉ xảy ra tại Dần (giáp Sửu–Mão) hoặc Thân (giáp Mùi–Dậu) nơi Vũ Khúc và Thiên Tướng giáp cung; chặn khi gặp Tuần/Triệt hoặc sát tinh'),
      practicalCueVi: 'Tận dụng nền tảng thực tế về quản trị tài chính và chuẩn mực công việc để củng cố vị thế ổn định.',
      meaning: 'Cách Quý cục Tài Ấn Giáp Lộc tại Mệnh: nguồn ghi nhận thế bao bọc giữa tính thực tế và sự chuẩn mực quanh nguồn lộc, thuận cho tích lũy và uy tín. Đây là diễn ý tham khảo theo cách cục, không bảo đảm giàu sang.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.27 (L14575–14576).',
    });
  }

  // II.19.3.1 Sinh Bất Phùng Thời (Mệnh Dần/Thân có Liêm Trinh đơn thủ Vượng gặp Tuần/Triệt)
  if (
    !menh.voChinhDieu &&
    ['Dần', 'Thân'].includes(menh.branchVi) &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Liêm Trinh' &&
    formatBrightnessVi(menh.majorStars[0].brightness) === 'Vượng' &&
    (menh.tuanTrung || menh.trietLo)
  ) {
    push({
      term: 'Cách Sinh Bất Phùng Thời',
      section: '19.3.1',
      palace: 'Mệnh',
      condition: `Mệnh tại ${menh.branchVi} có Liêm Trinh đơn thủ (Vượng địa) gặp ${menh.tuanTrung && menh.trietLo ? 'Tuần Trung và Triệt Lộ' : menh.tuanTrung ? 'Tuần Trung' : 'Triệt Lộ'} án ngữ`,
      placementVi: describePalacePlacement(menh, ['Liêm Trinh']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh đơn thủ Vượng địa tại Dần/Thân gặp Tuần hoặc Triệt án ngữ; nếu sạch Tuần/Triệt sẽ trở về nhánh thuận mục 4.2.2', ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ']),
      practicalCueVi: 'Giữ sự kiên nhẫn theo đường dài, tích lũy thực lực chờ đúng thời điểm chín muồi thay vì nản chí ở giai đoạn đầu.',
      meaning: 'Nguồn lưu ý thế Liêm Trinh Vượng tại Dần/Thân gặp Tuần hoặc Triệt dễ tạo cảm giác chậm gặp thời cơ hoặc năng lực chưa được ghi nhận sớm như kỳ vọng. Đây là lời nhắc kiên trì theo nhịp dài hạn, không gán nhãn cố định về thân phận.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.3.1 (L14578–14579).',
    });
  }

  // II.19.3.6 Lộc Phùng Lưỡng Sát (Lộc Tồn/Hóa Lộc đồng cung cả Địa Không và Địa Kiếp tại Mệnh)
  if (
    (hasResident(menh, 'Lộc Tồn') || hasResident(menh, 'Hóa Lộc')) &&
    hasResident(menh, 'Địa Không') &&
    hasResident(menh, 'Địa Kiếp')
  ) {
    const locStar = hasResident(menh, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
    push({
      term: 'Cách Lộc Phùng Lưỡng Sát',
      section: '19.3.6',
      palace: 'Mệnh',
      condition: `Mệnh (${menh.branchVi}) có ${locStar} đồng cung cả Địa Không và Địa Kiếp`,
      placementVi: describePalacePlacement(menh, [locStar, 'Địa Không', 'Địa Kiếp']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Lộc Tồn hoặc Hóa Lộc đồng cung đồng thời cả Địa Không và Địa Kiếp tại Mệnh (xảy ra ở giờ Tý tại Hợi hoặc giờ Ngọ tại Tỵ)', ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ']),
      practicalCueVi: 'Ưu tiên quỹ dự phòng tách riêng và quản trị rủi ro chặt khi dòng tiền tăng nhanh để tránh hao hụt đột ngột.',
      meaning: 'Nguồn lưu ý tổ hợp Lộc đồng cung cả Địa Không và Địa Kiếp tại Mệnh khiến nhịp tích lũy dễ biến động mạnh, kiếm nhanh nhưng khó giữ nếu chủ quan. Đây là điểm nhắc kỷ luật tài chính, không gán nhãn cố định.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.3.6 (L14591–14592).',
    });
  }

  // II.19.3.8 Mã Lạc Không Vong (Thiên Mã cư trực tiếp Mệnh Tứ Sinh gặp Tuần/Triệt)
  if (
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(menh.branchVi) &&
    hasResident(menh, 'Thiên Mã') &&
    (menh.tuanTrung || menh.trietLo)
  ) {
    push({
      term: 'Cách Mã Lạc Không Vong',
      section: '19.3.8',
      palace: 'Mệnh',
      condition: `Mệnh tại ${menh.branchVi} có Thiên Mã cư trực tiếp gặp ${menh.tuanTrung && menh.trietLo ? 'Tuần Trung và Triệt Lộ' : menh.tuanTrung ? 'Tuần Trung' : 'Triệt Lộ'} án ngữ`,
      placementVi: describePalacePlacement(menh, ['Thiên Mã']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Mã cư trực tiếp tại Mệnh (Tứ Sinh Dần/Thân/Tỵ/Hợi) gặp Tuần Trung hoặc Triệt Lộ án ngữ; sạch Tuần/Triệt thì không kích hoạt', ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ']),
      practicalCueVi: 'Chuẩn bị kỹ kế hoạch dự phòng trước mỗi lần dịch chuyển, đổi hướng công việc để giảm hao sức ở chặng khởi đầu.',
      meaning: 'Nguồn lưu ý Thiên Mã tại Mệnh gặp Tuần hoặc Triệt dễ khiến nỗ lực bôn ba, xoay chuyển giai đoạn đầu gặp nhiều lực cản hơn dự tính. Đây là lời nhắc chuẩn bị phương án dự phòng, không định mệnh hóa kết cục.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.3.8 (L14595–14596).',
    });
  }
}

function isPalaceClear(palace: WebPalaceViewModel, extraBlockers: readonly string[] = []): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    !hasResident(palace, 'Kình Dương') &&
    !hasResident(palace, 'Hóa Kỵ') &&
    !extraBlockers.some((b) => hasResident(palace, b));
}

interface MenhMajorRuleSpec {
  id: string;
  star: string;
  section: string;
  brRef: string;
  branches: readonly string[];
  brightnesses: readonly string[];
  extraBlockers?: readonly string[];
  allowTuanTriet?: 'always' | 'ty-ngo';
  meaning: string;
  cue: string;
  flip: string;
}

const MENH_EXPANSION_RULES: readonly MenhMajorRuleSpec[] = [
  {
    id: 'TB-MENH-4.2.1-BRIGHT',
    star: 'Tử Vi',
    section: '4.2.1',
    brRef: '3.1',
    branches: ['Tỵ', 'Ngọ', 'Dần', 'Thân', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Địa Không', 'Địa Kiếp'],
    meaning: 'Nguồn mô tả khí chất có chủ kiến, khả năng bao quát và ý thức tự chủ cao; ở vị trí Miếu địa nổi bật sự đĩnh đạc, thẳng thắn, còn ở Vượng/Đắc địa nghiêng nhiều hơn về tính toán chiến lược. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay tuổi thọ.',
    cue: 'Khi đứng vai trò điều phối, nên giữ cân bằng giữa quyết đoán và lắng nghe để tránh cảm giác áp đặt.',
    flip: 'Tử Vi ở Miếu địa (Tỵ/Ngọ/Dần/Thân) thiên về nhân hậu, thẳng thắn; ở Vượng/Đắc (Thìn/Tuất/Sửu/Mùi) thiên về mưu lược, quyết đoán hơn; khác với Bình hòa (Hợi/Tý/Mão/Dậu); bị chặn nếu gặp Địa Không hoặc Địa Kiếp',
  },
  {
    id: 'TB-MENH-4.2.1-BINH',
    star: 'Tử Vi',
    section: '4.2.1',
    brRef: '3.1',
    branches: ['Tý', 'Hợi', 'Mão', 'Dậu'],
    brightnesses: ['Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Tham Lang'],
    meaning: 'Nguồn nhận xét Tử Vi ở thế Bình hòa thiên về sự ôn hòa, thẳng thắn và coi trọng ổn định hơn là phô trương quyền lực; nhịp tiến triển thường đều đặn khi có môi trường phù hợp. Đây là diễn ý tham khảo, không gán nhãn trí tuệ hay tuổi thọ.',
    cue: 'Nên xây thế mạnh chuyên sâu từng bước và chọn tập thể rõ quy trình thay vì chạy theo cạnh tranh ồn ào.',
    flip: 'chỉ áp dụng khi Tử Vi ở Bình hòa (Tý/Hợi hoặc tách riêng nhánh Tử–Tham Mão/Dậu); khác với Miếu/Vượng/Đắc và bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Tham Lang đồng cung',
  },
  {
    id: 'TB-MENH-4.2.2-BRIGHT',
    star: 'Liêm Trinh',
    section: '4.2.2',
    brRef: '3.2',
    branches: ['Thìn', 'Tuất', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất thẳng thắn, coi trọng nguyên tắc, dám xông xáo và có tinh thần kỷ luật cao nhưng dễ nóng nảy khi gặp chuyện trái ý. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay biến cố.',
    cue: 'Tận dụng sự quyết liệt cho mục tiêu rõ ràng, đồng thời đặt khoảng dừng trước khi phản hồi lúc căng thẳng.',
    flip: 'Liêm Trinh Miếu/Vượng/Đắc khác hẳn thế Hãm tại Tỵ/Hợi/Mão/Dậu; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.3-DIM',
    star: 'Thiên Đồng',
    section: '4.2.3',
    brRef: '3.3',
    branches: ['Ngọ', 'Dậu', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả tâm tính vẫn có nét hiền hòa nhưng dễ chóng chán, hay đổi mục tiêu giữa chừng và cần rèn sự nhất quán; về sinh kế nguồn gợi mở hướng kinh doanh hoặc giao thương linh hoạt. Đây là diễn ý tính cách tham khảo.',
    cue: 'Nên chia mục tiêu dài hạn thành chặng ngắn có mốc hoàn thành rõ ràng để giữ nhịp đều.',
    flip: 'Thiên Đồng Hãm khác với nhánh Miếu/Vượng/Đắc; riêng tại Tuất/Ngọ với tuổi can Đinh nguồn ghi nhận có yếu tố ứng hợp thuận hơn; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.4-BRIGHT',
    star: 'Vũ Khúc',
    section: '4.2.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Dần', 'Thân', 'Tý', 'Ngọ', 'Mão', 'Dậu'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    meaning: 'Nguồn mô tả khí chất quyết đoán, cương nghị, có tinh thần tổ chức và thiên hướng thực tế về tài chính, kinh doanh; đi kèm nét độc lập mạnh và đôi khi cứng rắn trong giao tiếp. Đây là diễn ý tính cách tham khảo, không dự báo tài sản hay tuổi thọ.',
    cue: 'Kết hợp tính dứt khoát với sự mềm mỏng trong phối hợp để tránh tạo khoảng cách với người thân và đồng đội.',
    flip: 'Vũ Khúc Miếu/Vượng/Đắc khác với Hãm địa tại Tỵ/Hợi (Vũ–Phá); riêng tại Sửu/Mùi (đồng cung Tham Lang) nguồn lưu ý giai đoạn đầu còn nhiều trắc trở, từ sau 30 tuổi mới dần vững nền',
  },
  {
    id: 'TB-MENH-4.2.5-BRIGHT',
    star: 'Thái Dương',
    section: '4.2.5',
    brRef: '3.5',
    branches: ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất cởi mở, thẳng thắn, giàu tinh thần trách nhiệm và sẵn lòng giúp đỡ người khác, tuy đôi lúc nóng tính hoặc ôm nhiều việc. Đây là diễn ý tính cách tham khảo, không dự báo giàu sang hay thể trạng.',
    cue: 'Giữ sự nhiệt huyết nhưng biết phân bổ năng lượng và giới hạn cam kết để tránh quá tải.',
    flip: 'Thái Dương sáng tại Dần–Ngọ (Miếu/Vượng) và Sửu/Mùi (Đắc, đồng cung Thái Âm) khác với Hãm địa tại Thân–Tý; nguồn cũng lưu ý sinh ban đêm giảm độ thuận và bị chặn nếu có Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.5-DIM',
    star: 'Thái Dương',
    section: '4.2.5',
    brRef: '3.5',
    branches: ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình', 'Thiên Riêu', 'Địa Không', 'Địa Kiếp'],
    allowTuanTriet: 'always',
    meaning: 'Nguồn mô tả bản tính vẫn giữ nét nhân hậu nhưng dễ thiếu sự bền bỉ khi gặp trở ngại ban đầu, thường phải tự xoay xở nhiều trước khi dần ổn về sau; tại Hợi/Tý có xu hướng thiên về suy tư, học thuật và đạo lý. Không suy diễn vấn đề thể chất hay tuổi thọ.',
    cue: 'Chú trọng rèn tính kiên trì theo kế hoạch dài hạn và tận dụng thế mạnh phân tích, nghiên cứu.',
    flip: 'Thái Dương Hãm tại Thân–Tý khác hẳn Miếu/Vượng/Đắc; tại Hợi/Tý nhấn nét chuộng văn chương, đạo lý và nếu gặp Tuần/Triệt án ngữ nguồn xếp cơ chế phản sáng; bị chặn nếu gặp Thiên Hình, Thiên Riêu, Địa Không, Địa Kiếp, Kình Dương hoặc Hóa Kỵ',
  },
  {
    id: 'TB-MENH-4.2.6-DIM',
    star: 'Thiên Cơ',
    section: '4.2.6',
    brRef: '3.6',
    branches: ['Dần', 'Hợi'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn ghi nhận vẫn có óc xoay xở thương mại hoặc khéo tay làm nghề thủ công, nhưng dễ suy tính ngắn hạn và nóng vội nếu thiếu nguyên tắc rõ ràng. Đây là diễn ý tính cách tham khảo, không gán nhãn đạo đức.',
    cue: 'Tập trung trau dồi tay nghề chuyên môn và kiểm chứng kỹ cam kết trước khi quyết định nhanh.',
    flip: 'Thiên Cơ Hãm (Dần đồng cung Thái Âm, Hợi đơn thủ) khác với nhánh Miếu/Vượng/Đắc; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.7-CORE',
    star: 'Thiên Phủ',
    section: '4.2.7',
    brRef: '3.7',
    branches: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    meaning: 'Nguồn mô tả khí chất ôn hòa, điềm đạm, biết cân nhắc thiệt hơn và có năng lực sắp xếp giải quyết việc khó theo hướng vững vàng, bền bỉ. Đây là diễn ý tính cách tham khảo, không bảo đảm giàu sang hay tuổi thọ.',
    cue: 'Phát huy khả năng quản trị nguồn lực và lập kế hoạch dự phòng, tránh rơi vào tâm lý quá cầu toàn hoặc ngại đổi mới.',
    flip: 'Thiên Phủ không có Hãm địa nhưng rất kỵ Tuần Trung, Triệt Lộ, Địa Không, Địa Kiếp và Thiên Không làm đổi hẳn chiều ổn định',
  },
  {
    id: 'TB-MENH-4.2.8-BRIGHT',
    star: 'Thái Âm',
    section: '4.2.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Thân', 'Tý', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất nhẹ nhàng, khoan hòa, tinh tế và có thiên hướng yêu thích văn chương, nghệ thuật hoặc công việc đòi hỏi sự chỉn chu, kiên nhẫn. Đây là diễn ý tính cách tham khảo, không dự báo tài sản hay tuổi thọ.',
    cue: 'Tạo môi trường làm việc yên ổn, có chiều sâu thẩm mỹ và tránh để sự nhạy cảm kéo dài thành do dự.',
    flip: 'Thái Âm sáng (Dậu/Tuất/Hợi/Thân/Tý/Sửu/Mùi) khác với Hãm địa tại Dần–Ngọ; nguồn lưu ý hợp sinh ban đêm hơn ban ngày và bị chặn nếu có Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.9-BRIGHT',
    star: 'Tham Lang',
    section: '4.2.9',
    brRef: '3.9',
    branches: ['Sửu', 'Mùi', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Riêu'],
    meaning: 'Nguồn mô tả tính cách năng động, thích giao tiếp, có óc tổ chức và tham vọng lớn, nhưng thường hăng hái lúc khởi đầu và dễ chán nản bỏ dở nếu thiếu kỷ luật duy trì. Đây là diễn ý tính cách tham khảo.',
    cue: 'Tập trung hoàn tất từng việc trọng tâm đến nơi đến chốn thay vì mở quá nhiều đầu việc cùng lúc.',
    flip: 'Tham Lang Miếu/Vượng/Đắc khác với Hãm địa tại Tý/Ngọ/Tỵ/Hợi/Mão/Dậu; riêng Sửu/Mùi (đồng cung Vũ Khúc) thường vất vả sớm và vững dần từ sau 30 tuổi; bị chặn nếu gặp Thiên Riêu đồng cung',
  },
  {
    id: 'TB-MENH-4.2.10-BRIGHT',
    star: 'Cự Môn',
    section: '4.2.10',
    brRef: '3.10',
    branches: ['Mão', 'Dậu', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    allowTuanTriet: 'ty-ngo',
    meaning: 'Nguồn mô tả khả năng quan sát, xét đoán sắc sảo và lối diễn đạt mạch lạc, thuyết phục; tại Tý/Ngọ mang nét tài năng ẩn sâu cần đúng dịp hoặc cơ chế mở khóa mới phát huy hết. Đây là diễn ý tính cách tham khảo.',
    cue: 'Dùng thế mạnh phân tích và ngôn ngữ để làm rõ vấn đề, đồng thời chú ý chọn thời điểm và tông giọng tránh tạo cảm giác tranh cãi.',
    flip: 'Cự Môn sáng khác với Hãm địa (Thìn/Tuất/Sửu/Mùi/Tỵ); riêng tại Tý/Ngọ (cách Thạch trung ẩn ngọc) nguồn nhấn mạnh cần có Hóa Lộc hoặc Tuần/Triệt thì tài năng dễ bộc lộ hơn; bị chặn nếu gặp Hóa Kỵ, Kình Dương hoặc Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.12-BRIGHT',
    star: 'Thiên Lương',
    section: '4.2.12',
    brRef: '3.12',
    branches: ['Ngọ', 'Thìn', 'Tuất', 'Tý', 'Mão', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    meaning: 'Nguồn mô tả khí chất điềm đạm, khoan hòa, coi trọng chữ tín và có khuynh hướng giúp đỡ, che chở người xung quanh. Đây là diễn ý tính cách tham khảo, không dự báo giàu sang hay tuổi thọ.',
    cue: 'Phát huy vai trò cố vấn, giữ chuẩn mực công việc nhưng tránh ôm trách nhiệm thay người khác quá mức.',
    flip: 'Thiên Lương sáng khác hẳn thế Hãm tại Tỵ/Hợi/Dậu và đảo chiều rất mạnh khi gặp Tuần/Triệt',
  },
  {
    id: 'TB-MENH-4.2.14-BRIGHT',
    star: 'Phá Quân',
    section: '4.2.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Thìn', 'Tuất'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất quyết liệt, dám nghĩ dám làm, ưa hành động và có năng lực xoay chuyển việc lớn nhưng dễ nóng vội, ưa tự khẳng định và trải qua nhiều nhịp lên xuống mạnh. Đây là diễn ý tính cách tham khảo.',
    cue: 'Tận dụng tinh thần khai phá vào giai đoạn cần đổi mới, đồng thời luôn chuẩn bị phương án dự phòng tài chính và lắng nghe góp ý trái chiều.',
    flip: 'Phá Quân Miếu/Vượng/Đắc khác với Hãm địa (Mão/Dậu/Dần/Thân/Tỵ/Hợi); nguồn lưu ý Miếu địa (Tý/Ngọ) ứng hợp can Đinh/Kỷ/Quý hơn và bị chặn nếu gặp Thiên Hình đồng cung',
  },
];

interface PhucDucRuleSpec {
  id: string;
  mode: 'solo' | 'pair';
  stars: readonly string[];
  section: string;
  brRef: string;
  branches: readonly string[];
  brightnesses?: readonly string[];
  extraBlockers?: readonly string[];
  meaning: (branchVi: string) => string;
  cue: string;
  flip: string;
}

const PHUC_DUC_EXPANSION_RULES: readonly PhucDucRuleSpec[] = [
  {
    id: 'TB-PHUC-6.1.1-SOLO',
    mode: 'solo',
    stars: ['Tử Vi'],
    section: '6.1.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    meaning: (b) => b === 'Ngọ'
      ? 'Nguồn ghi nhận Tử Vi đơn thủ tại Ngọ (Miếu) tạo nền tinh thần vững vàng và điểm tựa gia đình, dòng họ khá thuận. Đây là diễn ý tham khảo, không dự báo tuổi thọ.'
      : 'Nguồn ghi nhận Tử Vi đơn thủ tại Tý (Bình) mang sắc thái ổn định vừa phải, họ hàng tuy thưa người hơn nhưng vẫn giữ được nền nếp êm ấm. Không dự báo tuổi thọ.',
    cue: 'Duy trì sự gắn kết văn minh với gia đình và phát huy nề nếp tốt đã có.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) mạnh về điểm tựa tinh thần và gia tộc hơn Tý (Bình), và khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    id: 'TB-PHUC-6.1.3-DONGLUONG',
    mode: 'pair',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '6.1.3',
    brRef: '3.3',
    branches: ['Dần', 'Thân'],
    meaning: () => 'Nguồn mô tả đời sống tinh thần thiên về sự thanh thản, dễ giữ lòng bình an và có nền nếp gia tộc khá tốt. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
    cue: 'Giữ nhịp sinh hoạt điều độ, tránh tự cuốn vào cạnh tranh tiêu hao tinh thần.',
    flip: 'chỉ áp dụng khi Thiên Đồng và Thiên Lương đồng cung trực tiếp tại Dần/Thân; khác hẳn Thiên Đồng đơn thủ hay đồng cung Cự Môn/Thái Âm',
  },
  {
    id: 'TB-PHUC-6.1.3-DONGNGUYET',
    mode: 'pair',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '6.1.3',
    brRef: '3.3',
    branches: ['Tý', 'Ngọ'],
    meaning: (b) => b === 'Tý'
      ? 'Nguồn ghi nhận cặp Thiên Đồng – Thái Âm tại Tý (cùng Vượng) cho nền tinh thần thuận lợi và có điểm tựa khi mở rộng môi trường lập nghiệp. Không dự báo tuổi thọ.'
      : 'Nguồn lưu ý cặp Thiên Đồng – Thái Âm tại Ngọ (cùng Hãm) thường phải tự bươn chải xa nhà để tìm sự yên ổn thay vì dựa sẵn vào họ hàng. Không dự báo tuổi thọ.',
    cue: 'Nếu ở thế Ngọ, chủ động xây dựng mạng lưới hỗ trợ độc lập bên ngoài gia đình.',
    flip: 'tách cực rõ theo chi: tại Tý (cả hai Vượng) thuận nền tinh thần hơn hẳn Ngọ (cả hai Hãm, thiên về tự lập xa gia đình)',
  },
  {
    id: 'TB-PHUC-6.1.7-SOLO',
    mode: 'solo',
    stars: ['Thiên Phủ'],
    section: '6.1.7',
    brRef: '3.7',
    branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    meaning: (b) => ['Tỵ', 'Hợi'].includes(b)
      ? 'Nguồn nhận xét Thiên Phủ đơn thủ tại Tỵ/Hợi mang lại cảm giác yên ổn và nền tảng gia đình khá thuận. Không dự báo tuổi thọ.'
      : 'Nguồn nhận xét Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu tuy họ hàng có người khá giả nhưng thường phân tán nên hợp hướng tự lập xa quê hơn. Không dự báo tuổi thọ.',
    cue: 'Xác định rõ phần tự lực và phần gắn kết gia đình để không đặt kỳ vọng lệch thực tế.',
    flip: 'tách rõ Tỵ/Hợi (Đắc) với Sửu/Mùi/Mão/Dậu (họ hàng phân tán, hợp tự lập xa quê); bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    id: 'TB-PHUC-6.1.8-SOLO-MIEU',
    mode: 'solo',
    stars: ['Thái Âm'],
    section: '6.1.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi'],
    brightnesses: ['Miếu'],
    meaning: () => 'Nguồn mô tả đời sống tinh thần êm ấm, ít xáo trộn và nền tảng họ hàng tương đối ổn định, khá giả. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
    cue: 'Trân trọng sự bình ổn tinh thần và duy trì thói quen chăm sóc cảm xúc bền vững.',
    flip: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu địa tại Dậu/Tuất/Hợi; đối lập hoàn toàn với thế Hãm tại Mão/Thìn/Tỵ và tách riêng các cặp Đồng–Nguyệt, Nhật–Nguyệt, Cơ–Nguyệt',
  },
  {
    id: 'TB-PHUC-6.1.12-SOLO-BRIGHT',
    mode: 'solo',
    stars: ['Thiên Lương'],
    section: '6.1.12',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    meaning: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn ghi nhận Thiên Lương đơn thủ tại Tý/Ngọ tạo nền tinh thần thanh nhàn, dễ giữ bình tĩnh và có điểm tựa gia tộc rõ hơn. Không dự báo tuổi thọ.'
      : 'Nguồn ghi nhận Thiên Lương đơn thủ tại Sửu/Mùi thiên về sự bình ổn vừa phải và đời sống tinh thần điều độ. Không dự báo tuổi thọ.',
    cue: 'Duy trì lối sống điều độ và nguyên tắc rõ ràng để bảo toàn sự an tâm dài lâu.',
    flip: 'chỉ áp dụng khi Thiên Lương đơn thủ sáng tại Tý/Ngọ (Miếu/Vượng) hoặc Sửu/Mùi (Đắc); đối lập hoàn toàn với thế Hãm tại Tỵ/Hợi',
  },
  // Wave 2B Phúc Đức major-star completions (6.1.2, 6.1.4, 6.1.6, 6.1.9, 6.1.10, 6.1.14)
  {
    id: 'TB-PHUC-6.1.2-SOLO',
    mode: 'solo',
    stars: ['Liêm Trinh'],
    section: '6.1.2',
    brRef: '3.2',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Vượng'],
    meaning: () => 'Nguồn ghi nhận Liêm Trinh đơn thủ tại Dần/Thân (Vượng) cho nền tinh thần có bản lĩnh tự chủ, dù thường phải tự lo toan nhiều việc mới yên tâm. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
    cue: 'Phân bổ rõ công việc và thời gian nghỉ để giảm cảm giác tự gánh quá nhiều áp lực tinh thần.',
    flip: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân (Vượng); khác với Liêm–Phủ Thìn/Tuất, Liêm–Phá Mão/Dậu, Liêm–Tướng Tý/Ngọ và Liêm–Sát Sửu/Mùi',
  },
  {
    id: 'TB-PHUC-6.1.2-LIEMPHU',
    mode: 'pair',
    stars: ['Liêm Trinh', 'Thiên Phủ'],
    section: '6.1.2',
    brRef: '3.2',
    branches: ['Thìn', 'Tuất'],
    meaning: () => 'Nguồn ghi nhận cặp Liêm Trinh – Thiên Phủ đồng cung tại Thìn/Tuất tạo nền tinh thần vững chãi, dễ giữ được sự yên ổn và nề nếp gia đình. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
    cue: 'Duy trì sự ngăn nắp trong sinh hoạt và kết nối điều độ với người thân.',
    flip: 'chỉ áp dụng khi Liêm Trinh và Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất; khác với Liêm đơn thủ hay các cặp Liêm–Phá, Liêm–Tướng, Liêm–Sát',
  },
  {
    id: 'TB-PHUC-6.1.2-LIEMPHA',
    mode: 'pair',
    stars: ['Liêm Trinh', 'Phá Quân'],
    section: '6.1.2',
    brRef: '3.2',
    branches: ['Mão', 'Dậu'],
    meaning: () => 'Nguồn lưu ý cặp Liêm Trinh – Phá Quân đồng cung tại Mão/Dậu dễ khiến tâm thế bận rộn, nhiều suy tư và thường hợp hướng tự lập xa quê hơn là dựa sẵn vào họ hàng. Đây là diễn ý tham khảo.',
    cue: 'Chủ động xây khoảng lặng tái tạo năng lượng và giảm ôm đồm nhiều biến động cùng lúc.',
    flip: 'chỉ áp dụng khi Liêm Trinh và Phá Quân đồng cung trực tiếp tại Mão/Dậu; khác hẳn Liêm–Phủ Thìn/Tuất hay Liêm đơn thủ Dần/Thân',
  },
  {
    id: 'TB-PHUC-6.1.4-SOLO',
    mode: 'solo',
    stars: ['Vũ Khúc'],
    section: '6.1.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Miếu'],
    meaning: () => 'Nguồn mô tả Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu) tuy họ hàng thưa người nhưng có nền tảng thực tế vững, càng về sau tâm thế càng an ổn. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
    cue: 'Giữ nhịp tích lũy kỷ luật để tạo sự yên tâm vững chắc về lâu dài.',
    flip: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu); khác với Vũ–Phủ, Vũ–Tham, Vũ–Tướng, Vũ–Sát và Vũ–Phá',
  },
  {
    id: 'TB-PHUC-6.1.4-VUPHA',
    mode: 'pair',
    stars: ['Vũ Khúc', 'Phá Quân'],
    section: '6.1.4',
    brRef: '3.4',
    branches: ['Tỵ', 'Hợi'],
    meaning: () => 'Nguồn ghi nhận cặp Vũ Khúc – Phá Quân tại Tỵ/Hợi thiên về tự lập xa quê, giai đoạn đầu vất vả xoay xở nhưng về sau tự tạo được chỗ đứng ổn hơn. Đây là diễn ý tham khảo.',
    cue: 'Ưu tiên lộ trình tự lực rõ mốc và chuẩn bị quỹ dự phòng cho những giai đoạn thay đổi.',
    flip: 'chỉ áp dụng khi Vũ Khúc và Phá Quân đồng cung trực tiếp tại Tỵ/Hợi; khác hẳn Vũ Khúc đơn thủ Thìn/Tuất hay cặp Vũ–Phủ Tý/Ngọ',
  },
  {
    id: 'TB-PHUC-6.1.6-SOLO',
    mode: 'solo',
    stars: ['Thiên Cơ'],
    section: '6.1.6',
    brRef: '3.6',
    branches: ['Tỵ', 'Ngọ', 'Mùi', 'Hợi', 'Tý', 'Sửu'],
    meaning: (b) => ['Tỵ', 'Ngọ', 'Mùi'].includes(b)
      ? 'Nguồn ghi nhận Thiên Cơ đơn thủ tại Tỵ/Ngọ/Mùi cho đời sống tinh thần khá ổn, họ hàng tuy thưa nhưng có nền tảng tự chủ. Đây là diễn ý tham khảo.'
      : 'Nguồn ghi nhận Thiên Cơ đơn thủ tại Hợi/Tý/Sửu thường có xu hướng họ hàng sống phân tán và thiên về tự lập đường xa. Đây là diễn ý tham khảo.',
    cue: 'Duy trì nhịp suy nghĩ mạch lạc và không để việc tính toán quá nhiều làm mệt mỏi tinh thần.',
    flip: 'phân tách Tỵ/Ngọ/Mùi với Hợi/Tý/Sửu; khác hẳn cặp Cơ–Cự Mão/Dậu, Cơ–Lương Thìn/Tuất và chặn các nhánh định kiến giới',
  },
  {
    id: 'TB-PHUC-6.1.9-SOLO',
    mode: 'solo',
    stars: ['Tham Lang'],
    section: '6.1.9',
    brRef: '3.9',
    branches: ['Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Vượng', 'Đắc'],
    meaning: (b) => ['Thìn', 'Tuất'].includes(b)
      ? 'Nguồn mô tả Tham Lang đơn thủ tại Thìn/Tuất (Vượng) càng về sau tâm thế càng an vui, họ hàng thường có người lập nghiệp xa quê. Đây là diễn ý tham khảo, không dự báo tuổi thọ.'
      : 'Nguồn mô tả Tham Lang đơn thủ tại Dần/Thân (Đắc) cho nền tinh thần ở mức bình ổn vừa phải, có xu hướng chủ động tìm niềm vui từ trải nghiệm bên ngoài. Đây là diễn ý tham khảo.',
    cue: 'Cân bằng giữa nhu cầu trải nghiệm mới mẻ với nhịp sinh hoạt điều độ để giữ tinh thần bền bỉ.',
    flip: 'chỉ áp dụng cho Tham Lang đơn thủ Thìn/Tuất (Vượng) hoặc Dần/Thân (Đắc); chặn hoàn toàn nhánh Hãm Tý/Ngọ và tách riêng cặp Vũ–Tham',
  },
  {
    id: 'TB-PHUC-6.1.10-SOLO',
    mode: 'solo',
    stars: ['Cự Môn'],
    section: '6.1.10',
    brRef: '3.10',
    branches: ['Hợi', 'Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Đắc'],
    meaning: () => 'Nguồn ghi nhận Cự Môn đơn thủ sáng tại Hợi/Tý/Ngọ tạo nền tinh thần khá ổn, về sau dễ giữ được nhịp sống an nhàn hơn sau khi đã tự lập. Đây là diễn ý tham khảo.',
    cue: 'Giữ giao tiếp thẳng thắn nhưng mềm mỏng trong gia tộc để hạn chế hiểu lầm lời nói.',
    flip: 'chỉ áp dụng cho Cự Môn đơn thủ tại Hợi/Tý/Ngọ (Vượng/Đắc); chặn các nhánh Hãm và đoạn lỗi bản in L8255–8263',
  },
  {
    id: 'TB-PHUC-6.1.14-SOLO',
    mode: 'solo',
    stars: ['Phá Quân'],
    section: '6.1.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Đắc', 'Hãm'],
    meaning: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn mô tả Phá Quân đơn thủ tại Tý/Ngọ (Miếu) hợp hướng lập nghiệp xa quê để tự tạo không gian tinh thần độc lập và chủ động. Đây là diễn ý tham khảo, không dự báo tuổi thọ.'
      : ['Thìn', 'Tuất'].includes(b)
        ? 'Nguồn mô tả Phá Quân đơn thủ tại Thìn/Tuất (Đắc) thiên về sớm rời nền cũ để tự lập, trải qua rèn luyện rồi ổn dần. Đây là diễn ý tham khảo.'
        : 'Nguồn lưu ý Phá Quân đơn thủ tại Dần/Thân (Hãm) khiến đời sống tinh thần dễ nhiều trăn trở và phải tự xoay xở nhiều hơn so với các chi sáng. Đây là diễn ý tham khảo.',
    cue: 'Chủ động đặt ranh giới nghỉ ngơi rõ ràng và tránh dồn nhiều thay đổi lớn vào cùng một thời điểm.',
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu), Thìn/Tuất (Đắc) và Dần/Thân (Hãm); khác hẳn khi đồng cung Tử Vi, Liêm Trinh hay Vũ Khúc',
  },
];

/**
 * Sibling focus-star and guarded pair readings for Mệnh (II.4.2.11, II.4.2.13, II.4.1.1)
 * and Phúc Đức (II.6.1.11, II.6.1.13, II.6.1.25, II.6.1.43, and reviewed pairReadings).
 * Kept separate from menhThanReading() and selfSourceReading() to preserve their exact contracts.
 */
export function selfFocusReadings(bundle: WebFullBundle): GroundedReadingNote[] {
  const sheet = bundle.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') {
    return [];
  }

  const out: GroundedReadingNote[] = [];
  const seen = new Set<string>();
  const push = (note: GroundedReadingNote) => {
    const key = `${note.palace}|${note.section}|${note.term}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(note);
    }
  };

  // 1. Mệnh focus stars (II.4.2.11 Thiên Tướng, II.4.2.13 Thất Sát) + Thân framing (II.4.1.1)
  const menh = sheet.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh');
  const than = sheet.palacesByBranch.find((p) => p.isThan);
  const thanCue = than
    ? than.palaceName === 'Mệnh'
      ? 'Thân đồng cung Mệnh: theo mục 4.1.1, khi xem giai đoạn từ 30 tuổi trở đi, nguồn vẫn tập trung ngay tại cung Mệnh.'
      : `Thân cư cung ${than.palaceName} (${than.branchVi}): theo mục 4.1.1, từ 30 tuổi trở đi cần xét thêm cung Thân nhưng vẫn giữ gốc cung Mệnh.`
    : undefined;

  if (menh && !menh.voChinhDieu && isPalaceClear(menh, ['Thiên Hình'])) {
    const tt = menh.majorStars.find((s) => s.name === 'Thiên Tướng');
    if (tt) {
      const brRaw = tt.brightness ?? '';
      const brVi = formatBrightnessVi(tt.brightness);
      if (BRIGHT.has(brRaw)) {
        push({
          term: 'Thiên Tướng',
          section: '4.2.11',
          palace: 'Mệnh',
          condition: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
          placementVi: describePalacePlacement(menh, ['Thiên Tướng']),
          flipConditionVi: buildFlipCondition('Thiên Tướng sáng (Miếu/Vượng/Đắc) khác với vị trí Hãm tại Mão/Dậu; đồng thời bị chặn hoặc đổi hướng nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: 'Nguồn mô tả khí chất thiên về đôn hậu, thẳng thắn, coi trọng chừng mực và hình thức; chuộng sự rõ ràng trong cách cư xử. Đây là diễn ý tính cách tham khảo, không gán nhãn cố định hay dự báo giàu sang, tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ sáng tại mục 3.11.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu'].includes(menh.branchVi)) {
        push({
          term: 'Thiên Tướng',
          section: '4.2.11',
          palace: 'Mệnh',
          condition: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
          placementVi: describePalacePlacement(menh, ['Thiên Tướng']),
          flipConditionVi: buildFlipCondition('Thiên Tướng Hãm tại Mão/Dậu khác với các vị trí Miếu/Vượng/Đắc; đồng thời bị chặn nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: 'Nguồn mô tả bản tính vẫn có nét đôn hậu nhưng dễ đam mê nhất thời và đôi lúc thiếu tính toán đường dài nếu không tự giữ kỷ luật. Đây là diễn ý có điều kiện, không dự báo cuộc đời.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ Hãm tại mục 3.11.',
        });
      }
    }

    const ts = menh.majorStars.find((s) => s.name === 'Thất Sát');
    if (ts) {
      const brRaw = ts.brightness ?? '';
      const brVi = formatBrightnessVi(ts.brightness);
      if (BRIGHT.has(brRaw)) {
        const posture = ['Dần', 'Thân'].includes(menh.branchVi)
          ? ' (tại Dần/Thân nguồn xếp thế Triều Đẩu)'
          : ['Tý', 'Ngọ'].includes(menh.branchVi)
            ? ' (tại Tý/Ngọ nguồn xếp thế Ngưỡng Đẩu)'
            : '';
        push({
          term: 'Thất Sát',
          section: '4.2.13',
          palace: 'Mệnh',
          condition: `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
          placementVi: describePalacePlacement(menh, ['Thất Sát']),
          flipConditionVi: buildFlipCondition('Thất Sát Miếu/Vượng/Đắc khác với vị trí Hãm tại Mão/Dậu/Thìn/Tuất (riêng Mão/Dậu tuổi can Ất/Tân có nhánh giảm bất lợi); đồng thời bị chặn nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: `Nguồn mô tả khí chất can đảm, cương nghị, dám gánh việc khó nhưng nhịp đời thường có nhiều bước lên xuống mạnh${posture}. Đây là diễn ý tính cách tham khảo, không dự báo biến cố hay tuổi thọ.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ sáng tại mục 3.13.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu', 'Thìn', 'Tuất'].includes(menh.branchVi)) {
        const lunarStem = bundle.temporal?.pillars?.lunarYearPillar?.stemVi ?? '';
        const isAtTanMaoDau = ['Mão', 'Dậu'].includes(menh.branchVi) && ['Ất', 'Tân'].includes(lunarStem);
        push({
          term: 'Thất Sát',
          section: '4.2.13',
          palace: 'Mệnh',
          condition: isAtTanMaoDau
            ? `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm, tuổi can ${lunarStem}`
            : `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
          placementVi: describePalacePlacement(menh, ['Thất Sát']),
          flipConditionVi: buildFlipCondition(
            isAtTanMaoDau
              ? 'nhánh giảm bất lợi này chỉ áp dụng khi Thất Sát Hãm tại Mão/Dậu gặp tuổi can Ất hoặc Tân; ở can năm khác hoặc tại Thìn/Tuất sẽ đổi sang nhánh Hãm thông thường, và bị chặn nếu có Thiên Hình đồng cung'
              : 'tại Mão/Dậu nếu thuộc tuổi can Ất hoặc Tân thì nguồn ghi nhận yếu tố ứng hợp đỡ bất lợi hơn; khác hẳn các vị trí Miếu/Vượng/Đắc và bị chặn nếu có Thiên Hình đồng cung',
          ),
          practicalCueVi: thanCue,
          meaning: isAtTanMaoDau
            ? 'Nguồn lưu ý Thất Sát ở vị trí Hãm thường nhiều vất vả, nhưng riêng tại Mão/Dậu với tuổi can Ất hoặc Tân thì có yếu tố ứng hợp giúp giảm bớt phần bất lợi so với các can tuổi khác. Đây là diễn ý có điều kiện, không dự báo biến cố hay tuổi thọ.'
            : 'Nguồn lưu ý Thất Sát ở vị trí Hãm dễ tạo cảm giác vất vả, thiếu điểm tựa ổn định và phải tự xoay xở nhiều hơn so với các vị trí sáng. Đây là diễn ý tham khảo, không suy diễn tai họa hay số phận cố định.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ Hãm tại mục 3.13.',
        });
      }
    }
  }

  // 1b. Expanded Mệnh 12 remaining major stars (completing 14/14 in II.4.2.1–14, zero overlap with menhThanReading)
  if (menh && !menh.voChinhDieu && !hasResident(menh, 'Kình Dương') && !hasResident(menh, 'Hóa Kỵ')) {
    for (const rule of MENH_EXPANSION_RULES) {
      const resident = menh.majorStars.find((s) => s.name === rule.star);
      if (!resident || !rule.branches.includes(menh.branchVi)) continue;
      const brVi = formatBrightnessVi(resident.brightness);
      if (!brVi || !rule.brightnesses.includes(brVi)) continue;
      const hasTuanTriet = Boolean(menh.tuanTrung || menh.trietLo);
      const tuanTrietAllowed =
        rule.allowTuanTriet === 'always' ||
        (rule.allowTuanTriet === 'ty-ngo' && ['Tý', 'Ngọ'].includes(menh.branchVi));
      if (hasTuanTriet && !tuanTrietAllowed) continue;
      if (rule.extraBlockers?.some((b) => hasResident(menh, b))) continue;
      const prefix =
        rule.id === 'TB-MENH-4.2.5-DIM' && hasTuanTriet
          ? 'Tại vị trí Hãm gặp Tuần/Triệt án ngữ, nguồn ghi nhận cơ chế phản sáng giúp giảm bớt trở ngại ban đầu. '
          : rule.id === 'TB-MENH-4.2.10-BRIGHT' &&
              ['Tý', 'Ngọ'].includes(menh.branchVi) &&
              (hasTuanTriet || hasResident(menh, 'Hóa Lộc'))
            ? 'Tại Tý/Ngọ (cách Thạch trung ẩn ngọc) có yếu tố mở khóa đồng cung giúp tài năng dễ bộc lộ rõ hơn. '
            : '';
      push({
        term: rule.star,
        section: rule.section,
        palace: 'Mệnh',
        condition: `${rule.star} cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
        placementVi: describePalacePlacement(menh, [rule.star]),
        flipConditionVi: buildFlipCondition(rule.flip, tuanTrietAllowed ? ['Tuần', 'Triệt'] : undefined),
        practicalCueVi: thanCue ? `${rule.cue} ${thanCue}` : rule.cue,
        meaning: `${prefix}${rule.meaning}`,
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section} và 4.1.1; đối chiếu độ ${brVi} tại mục ${rule.brRef}.`,
      });
    }
  }

  // 1c. Wave 2B Mệnh clean auxiliary rules: II.4.2.15 (Văn Xương / Văn Khúc) & II.4.2.23 (Hóa Lộc / Quyền / Khoa — NO Hóa Kỵ!)
  if (menh && isPalaceClear(menh)) {
    const xkStars = [
      ...(hasResident(menh, 'Văn Xương') ? ['Văn Xương'] : []),
      ...(hasResident(menh, 'Văn Khúc') ? ['Văn Khúc'] : []),
    ];
    if (xkStars.length > 0) {
      const isDac = ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'].includes(menh.branchVi);
      push({
        term: xkStars.join(' – '),
        section: '4.2.15',
        palace: 'Mệnh',
        condition: `${xkStars.join(' và ')} cư trực tiếp tại Mệnh ${menh.branchVi} (${isDac ? 'Đắc địa' : 'vị trí thường/Hãm'})`,
        placementVi: describePalacePlacement(menh, xkStars),
        flipConditionVi: buildFlipCondition('phân biệt vị trí Đắc địa (Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi) với các chi còn lại; chặn các nhánh ngoại lệ định tính và bị chặn khi gặp Tuần/Triệt/Kình/Kỵ'),
        practicalCueVi: 'Nuôi dưỡng thế mạnh học hỏi, diễn đạt và tính thẩm mỹ như điểm tựa chuyên môn dài hạn.',
        meaning: isDac
          ? 'Nguồn ghi nhận nét ham học, tư duy sáng rõ, có khiếu văn chương hoặc nghệ thuật và phong thái lịch thiệp. Đây là diễn ý tính cách tham khảo theo phụ tinh, không bảo đảm khoa bảng.'
          : 'Nguồn ghi nhận vẫn có óc nhạy bén và sự tinh tế trong diễn đạt nhưng cần giữ tính tập trung bền bỉ để chuyển ý tưởng thành thành quả rõ nét. Đây là diễn ý tham khảo theo phụ tinh.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.15 (L5897–5935).',
      });
    }

    const catHoa = (['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'] as const).filter((h) => hasResident(menh, h));
    if (catHoa.length > 0) {
      const hosts = catHoa.map((h) => {
        const hit = [...menh.majorStars, ...menh.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
        return hit?.name ?? h;
      });
      const traits: string[] = [];
      if (catHoa.includes('Hóa Lộc')) traits.push('Hóa Lộc gợi nét cởi mở, nhanh nhạy và dễ tạo thiện cảm');
      if (catHoa.includes('Hóa Quyền')) traits.push('Hóa Quyền gợi tinh thần tự chủ, có chủ kiến và trách nhiệm cao');
      if (catHoa.includes('Hóa Khoa')) traits.push('Hóa Khoa gợi nét ôn hòa, ưa học hỏi và cách xử lý vấn đề điềm tĩnh');
      push({
        term: catHoa.join(' – '),
        section: '4.2.23',
        palace: 'Mệnh',
        condition: `${catHoa.join(', ')} cư trực tiếp tại Mệnh ${menh.branchVi}`,
        placementVi: describePalacePlacement(menh, [...new Set(hosts)]),
        flipConditionVi: buildFlipCondition('chỉ xét các hóa tinh cát (Hóa Lộc, Hóa Quyền, Hóa Khoa) cư trực tiếp tại Mệnh; tách riêng và chặn phần Hóa Kỵ tại mục 4.2.23 do chứa diễn ý nhạy cảm ngoài phạm vi an toàn'),
        practicalCueVi: 'Phát huy điểm mạnh sẵn có của hóa tinh đi kèm sự kỷ luật và lắng nghe phản hồi xung quanh.',
        meaning: `Nguồn ghi nhận sắc thái bổ trợ tích cực tại Mệnh: ${traits.join('; ')}. Một hóa tinh đơn lẻ chỉ là nét bổ trợ, không ấn định toàn bộ lá số.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.23 (L6951–6999).',
      });
    }
  }

  // 1d. II.19 Verified high + medium Phân cục patterns on Mệnh & Thân (27 patterns total)
  if (menh) {
    evaluateMenhPhanCuc(sheet.palacesByBranch, menh, than, push);
  }

  // 2. Phúc Đức focus stars (II.6.1.11, II.6.1.13), reviewed pairs, and Hóa Kỵ (II.6.1.43 vs II.6.1.25)
  const pd = sheet.palacesByBranch.find((p) => p.palaceName === 'Phúc Đức');
  if (pd) {
    const pdMajors = pd.majorStars;
    const pdNames = new Set(pdMajors.map((s) => s.name));

    if (!pd.voChinhDieu && isPalaceClear(pd)) {
      // II.6.1.11 Thiên Tướng
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thiên Tướng') {
        const br = formatBrightnessVi(pdMajors[0].brightness);
        if (['Tỵ', 'Hợi', 'Sửu', 'Mùi'].includes(pd.branchVi) && br === 'Đắc') {
          push({
            term: 'Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Đắc`,
            placementVi: describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn mô tả nền tinh thần và không khí họ hàng tương đối yên ổn, có điểm tựa để giữ sự bình tâm. Đây là diễn ý tham khảo, không dự báo tuổi thọ hay kết cục.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Đắc tại mục 3.11.',
          });
        } else if (['Mão', 'Dậu'].includes(pd.branchVi) && br === 'Hãm') {
          push({
            term: 'Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Tỵ/Hợi/Sửu/Mùi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn lưu ý giai đoạn đầu dễ có trắc trở hoặc kém yên tâm về nền tinh thần, về sau có xu hướng thuận ổn hơn. Đây là diễn ý có điều kiện, không dự báo cố định.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Hãm tại mục 3.11.',
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thiên Tướng')) {
        if (pdNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(pd.branchVi)) {
          push({
            term: 'Liêm Trinh – Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Liêm Trinh và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với đơn thủ hay cặp Tử–Tướng, Vũ–Tướng'),
            meaning: 'Nguồn lưu ý đời sống tinh thần dễ vướng bận lo toan và khó giữ nhịp nhàn tĩnh nếu ôm nhiều việc cùng lúc. Đây là diễn ý tham khảo, không gán nhãn cố định.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11.',
          });
        } else if (pdNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(pd.branchVi)) {
          push({
            term: 'Vũ Khúc – Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Vũ Khúc và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; khác với đơn thủ hay cặp Tử–Tướng, Liêm–Tướng'),
            meaning: 'Nguồn ghi nhận nền tảng gia đình và đời sống tinh thần có chỗ dựa thực tế, dễ duy trì nhịp sinh hoạt ngăn nắp. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11.',
          });
        }
      }

      // II.6.1.13 Thất Sát (skip Tử–Sát Tỵ/Hợi already in selfSourceReading 6.1.1; Liêm–Sát uses pairReadings 6.1.2 below)
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thất Sát') {
        const br = formatBrightnessVi(pdMajors[0].brightness);
        if (['Dần', 'Thân'].includes(pd.branchVi) && br === 'Miếu') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn nhấn vào xu hướng tự lập, dễ tạo chỗ đứng riêng khi đi xa quê hoặc rời môi trường quen thuộc; họ hàng thường sống phân tán hơn là ở gần nhau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13.',
          });
        } else if (['Tý', 'Ngọ'].includes(pd.branchVi) && br === 'Miếu') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn mô tả thuận lợi và trắc trở dễ đan xen, khuynh hướng tự lập xa nhà rõ nét hơn là dựa vào nền sẵn có. Đây là diễn ý có điều kiện, không dự báo biến cố.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13.',
          });
        } else if (['Thìn', 'Tuất'].includes(pd.branchVi) && br === 'Hãm') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng áp lực lo toan hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn lưu ý đời sống tinh thần dễ chịu nhiều thử thách và áp lực lo toan hơn so với các vị trí sáng; cần chủ động giữ nhịp nghỉ ngơi và chỗ dựa lành mạnh. Không suy diễn tai họa hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Hãm tại mục 3.13.',
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thất Sát') && pdNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(pd.branchVi)) {
        push({
          term: 'Vũ Khúc – Thất Sát',
          section: '6.1.13',
          palace: 'Phúc Đức',
          condition: `Vũ Khúc và Thất Sát đồng cung tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát'),
          meaning: 'Nguồn lưu ý tâm thế dễ căng thẳng và nhiều lo toan khi tự gánh vác nhiều việc; nên tách rạch ròi giữa công việc và thời gian hồi phục tinh thần. Không suy diễn biến cố hay tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13.',
        });
      }

      // Unwired reviewed pairReadings for Phúc Đức (skipping Tử–Phủ, Tử–Sát, Tử–Phá already in selfSourceReading)
      if (pdMajors.length === 2) {
        const pair = matchDirectPairReading(pd, 'Phúc Đức');
        if (pair && !(pair[1] === 'Tử Vi' && ['Thiên Phủ', 'Thất Sát', 'Phá Quân'].includes(pair[2]))) {
          const [, first, second, , section, reading] = pair;
          const extraFlip = first === 'Thái Dương' && second === 'Thái Âm'
            ? `chỉ áp dụng khi cặp Thái Dương – Thái Âm cư trực tiếp tại ${pd.branchVi} mà không có Hóa Kỵ; nếu thêm Hóa Kỵ đồng cung tại Sửu/Mùi thì nguồn đổi sang ngoại lệ mục 6.1.43`
            : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${pd.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`;
          push({
            term: `${first} – ${second}`,
            section,
            palace: 'Phúc Đức',
            condition: `${first} và ${second} đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, [first, second]),
            flipConditionVi: buildFlipCondition(extraFlip),
            meaning: `${reading} Đây là diễn ý theo tổ hợp tại cung Phúc Đức, không dự báo số phận.`,
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}.`,
          });
        }
      }

      // Expanded verified Phúc Đức solo & pair rules (II.6.1.1, 6.1.3, 6.1.7, 6.1.8, 6.1.12)
      for (const rule of PHUC_DUC_EXPANSION_RULES) {
        if (!rule.branches.includes(pd.branchVi)) continue;
        if (rule.extraBlockers?.some((b) => hasResident(pd, b))) continue;
        if (rule.mode === 'solo') {
          if (pdMajors.length !== 1 || pdMajors[0]?.name !== rule.stars[0]) continue;
          const brVi = formatBrightnessVi(pdMajors[0].brightness);
          if (rule.brightnesses && (!brVi || !rule.brightnesses.includes(brVi))) continue;
          push({
            term: rule.stars[0]!,
            section: rule.section,
            palace: 'Phúc Đức',
            condition: `${rule.stars[0]} đơn thủ tại Phúc Đức ${pd.branchVi}${brVi ? `, độ ${brVi}` : ''}`,
            placementVi: describePalacePlacement(pd, rule.stars),
            flipConditionVi: buildFlipCondition(rule.flip),
            practicalCueVi: rule.cue,
            meaning: rule.meaning(pd.branchVi),
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}; đối chiếu độ sáng tại mục ${rule.brRef}.`,
          });
        } else {
          if (pdMajors.length !== 2 || !rule.stars.every((s) => pdNames.has(s))) continue;
          push({
            term: `${rule.stars[0]} – ${rule.stars[1]}`,
            section: rule.section,
            palace: 'Phúc Đức',
            condition: `${rule.stars[0]} và ${rule.stars[1]} đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, rule.stars),
            flipConditionVi: buildFlipCondition(rule.flip),
            practicalCueVi: rule.cue,
            meaning: rule.meaning(pd.branchVi),
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}.`,
          });
        }
      }
      // Wave 2B: II.6.1.5 Thái Dương sáng (Dần–Ngọ; skipping Nhật–Nguyệt Sửu/Mùi pair & blocking Hãm L8110–8126)
      if (
        ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ'].includes(pd.branchVi) &&
        pdMajors.some((s) => s.name === 'Thái Dương' && BRIGHT.has(s.brightness ?? ''))
      ) {
        const sunStar = pdMajors.find((s) => s.name === 'Thái Dương')!;
        const brVi = formatBrightnessVi(sunStar.brightness);
        push({
          term: 'Thái Dương',
          section: '6.1.5',
          palace: 'Phúc Đức',
          condition: `Thái Dương sáng (${brVi ?? 'Miếu/Vượng'}) cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Thái Dương']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thái Dương ở vị trí sáng (Dần/Mão/Thìn/Tỵ/Ngọ); khác với cặp Nhật–Nguyệt Sửu/Mùi và chặn hoàn toàn nhánh Hãm L8110–8126'),
          practicalCueVi: 'Duy trì tinh thần cởi mở, minh bạch và gắn kết tích cực với truyền thống gia đình.',
          meaning: 'Nguồn ghi nhận Thái Dương ở vị trí sáng tại Phúc Đức tạo nền tinh thần quang minh, gia tộc dễ có uy tín và nhiều điểm tựa tích cực. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.5 (L8106–8108); đối chiếu độ ${brVi ?? 'sáng'} tại mục 3.5.`,
        });
      }
    }

    // II.6.1.22 Hóa Lộc & Wave 2B Phúc Đức clean auxiliary rules (6.1.21, 6.1.23, 6.1.24, 6.1.29, 6.1.34, 6.1.35)
    if (isPalaceClear(pd)) {
      if (hasResident(pd, 'Hóa Lộc')) {
        const locHost = [...pd.majorStars, ...pd.minorStars].find(
          (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
        );
        push({
          term: 'Hóa Lộc',
          section: '6.1.22',
          palace: 'Phúc Đức',
          condition: `Hóa Lộc cư trực tiếp tại Phúc Đức ${pd.branchVi}${locHost && locHost.name !== 'Hóa Lộc' ? ` (gắn với ${locHost.name})` : ''}`,
          placementVi: describePalacePlacement(pd, [locHost?.name ?? 'Hóa Lộc']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Lộc cư trực tiếp tại Phúc Đức; không tính sao mượn hoặc chiếu từ cung đối'),
          practicalCueVi: 'Dùng sự thuận lợi về tâm thế để xây kế hoạch dài hạn thay vì chủ quan.',
          meaning: 'Nguồn ghi nhận một tín hiệu thuận về sự yên tâm trong sinh kế và nền tảng đời sống tinh thần, giảm cảm giác lo âu thường trực về thiếu hụt. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.22.',
        });
      }

      if (hasResident(pd, 'Lộc Tồn')) {
        push({
          term: 'Lộc Tồn',
          section: '6.1.21',
          palace: 'Phúc Đức',
          condition: `Lộc Tồn cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Lộc Tồn']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Lộc Tồn cư trực tiếp tại Phúc Đức và sạch Tuần/Triệt/Hóa Kỵ'),
          practicalCueVi: 'Giữ nhịp sống chừng mực, chủ động kết nối với người thân dù mỗi người sống ở một nơi khác nhau.',
          meaning: 'Nguồn ghi nhận nền tinh thần khá yên ổn và có sự tự chủ nhất định, nhưng trong họ thường thưa người hoặc sống phân tán. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.21 (L8476–8487).',
        });
      }

      if (hasResident(pd, 'Hóa Quyền')) {
        const qHost = [...pd.majorStars, ...pd.minorStars].find(
          (s) => s.name === 'Hóa Quyền' || s.sihuaTransform === 'Hóa Quyền',
        );
        push({
          term: 'Hóa Quyền',
          section: '6.1.23',
          palace: 'Phúc Đức',
          condition: `Hóa Quyền cư trực tiếp tại Phúc Đức ${pd.branchVi}${qHost && qHost.name !== 'Hóa Quyền' ? ` (gắn với ${qHost.name})` : ''}`,
          placementVi: describePalacePlacement(pd, [qHost?.name ?? 'Hóa Quyền']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Quyền cư trực tiếp tại Phúc Đức; không tính sao chiếu từ cung đối'),
          practicalCueVi: 'Dùng uy tín cá nhân để giữ sự hài hòa chung trong gia đình thay vì áp đặt quan điểm.',
          meaning: 'Nguồn ghi nhận tín hiệu thuận về vị thế tinh thần, dễ được người xung quanh nể trọng và nền nếp gia tộc có uy tín nhất định. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.23 (L8494–8499).',
        });
      }

      if (hasResident(pd, 'Hóa Khoa')) {
        const kHost = [...pd.majorStars, ...pd.minorStars].find(
          (s) => s.name === 'Hóa Khoa' || s.sihuaTransform === 'Hóa Khoa',
        );
        push({
          term: 'Hóa Khoa',
          section: '6.1.24',
          palace: 'Phúc Đức',
          condition: `Hóa Khoa cư trực tiếp tại Phúc Đức ${pd.branchVi}${kHost && kHost.name !== 'Hóa Khoa' ? ` (gắn với ${kHost.name})` : ''}`,
          placementVi: describePalacePlacement(pd, [kHost?.name ?? 'Hóa Khoa']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Khoa cư trực tiếp tại Phúc Đức; không tính sao chiếu từ cung đối'),
          practicalCueVi: 'Duy trì thói quen học hỏi, đọc sách và giữ tư duy sáng suốt làm điểm tựa tinh thần.',
          meaning: 'Nguồn ghi nhận nền tinh thần sáng suốt, ưa học hỏi và gia tộc có nét coi trọng học vấn, chữ tín. Đây là diễn ý tham khảo theo một hóa tinh, không dự báo tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.24 (L8500–8505).',
        });
      }

      if (['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(pd.branchVi) && hasResident(pd, 'Thiên Mã')) {
        push({
          term: 'Thiên Mã',
          section: '6.1.29',
          palace: 'Phúc Đức',
          condition: `Thiên Mã cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Thiên Mã']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Mã cư trực tiếp tại Phúc Đức (Tứ Sinh Dần/Thân/Tỵ/Hợi); đổi chủ đề nếu ở Tài Bạch (12.24) hay Điền Trạch (7.26)'),
          practicalCueVi: 'Cởi mở với cơ hội học tập, lập nghiệp xa quê và chủ động giữ liên lạc đều đặn với gia đình.',
          meaning: 'Nguồn liên hệ Thiên Mã tại Phúc Đức với khuynh hướng lập nghiệp xa quê, họ hàng tuy sống phân tán nhưng có người năng động, tiến đạt. Đây là diễn ý tham khảo theo một phụ tinh.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.29 (L8524–8529).',
        });
      }

      const qqStar = hasResident(pd, 'Ân Quang') ? 'Ân Quang' : hasResident(pd, 'Thiên Quý') ? 'Thiên Quý' : null;
      if (qqStar) {
        push({
          term: qqStar,
          section: '6.1.34',
          palace: 'Phúc Đức',
          condition: `${qqStar} cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, [qqStar]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Ân Quang hoặc Thiên Quý cư trực tiếp tại Phúc Đức và sạch Tuần/Triệt/Kình/Kỵ'),
          practicalCueVi: 'Trân trọng và đáp lại thiện chí từ gia đình, người thân cũng như những người sẵn lòng giúp đỡ.',
          meaning: 'Nguồn ghi nhận tín hiệu thuận về sự nâng đỡ, không khí gia đình ôn hòa và nền tảng tinh thần tương đối yên ổn. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.34 (L8569–8572).',
        });
      }

      const qpStar = hasResident(pd, 'Thiên Quan') ? 'Thiên Quan' : hasResident(pd, 'Thiên Phúc') ? 'Thiên Phúc' : null;
      if (qpStar) {
        push({
          term: qpStar,
          section: '6.1.35',
          palace: 'Phúc Đức',
          condition: `${qpStar} cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, [qpStar]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Quan hoặc Thiên Phúc cư trực tiếp tại Phúc Đức và sạch Tuần/Triệt/Kình/Kỵ'),
          practicalCueVi: 'Giữ lối sống thiện chí, chừng mực và nuôi dưỡng các thói quen giúp tâm thế an bình.',
          meaning: 'Nguồn ghi nhận nền tinh thần lành mạnh, đề cao sự tử tế và trong họ hàng có người nhân hậu, biết giữ nề nếp. Đây là diễn ý tham khảo theo một phụ tinh.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.35 (L8573–8578).',
        });
      }
    }

    // Hóa Kỵ at Phúc Đức: II.6.1.43 (Nhật–Nguyệt–Kỵ Sửu/Mùi positive flip) vs II.6.1.25 (general)
    const pdResidents = [...pd.majorStars, ...pd.minorStars];
    const kyStar = pdResidents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (kyStar && !pd.tuanTrung && !pd.trietLo) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(pd.branchVi) &&
        pdNames.has('Thái Dương') &&
        pdNames.has('Thái Âm');
      if (isNhatNguyetSuuMui) {
        push({
          term: 'Thái Dương – Thái Âm – Hóa Kỵ',
          section: '6.1.43',
          palace: 'Phúc Đức',
          condition: `Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Thái Dương', 'Thái Âm', 'Hóa Kỵ']),
          flipConditionVi: buildFlipCondition('ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; nếu thiếu một chính tinh hoặc khác chi sẽ đổi sang mục 6.1.25', ['Hóa Kỵ']),
          meaning: 'Ngoại lệ thuận tại Phúc Đức: nguồn ghi nhận đời sống tinh thần dễ giữ được nền ổn định, đi xa quê có thể dễ xoay xở hơn dù họ hàng khó gần gũi thường xuyên. Đây là diễn ý có điều kiện, không dự báo tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.43; đối chiếu mục 3.26.',
        });
      } else {
        const hasCompoundKyClause =
          pdNames.has('Cự Môn') ||
          hasResident(pd, 'Kình Dương') ||
          hasResident(pd, 'Đà La') ||
          (hasResident(pd, 'Địa Không') && hasResident(pd, 'Địa Kiếp'));
        if (!hasCompoundKyClause) {
          const dacNote = HOA_KY_DAC_BRANCHES.has(pd.branchVi)
            ? ` Tại chi ${pd.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa (đỡ nặng phần trở ngại hơn các chi khác).`
            : '';
          push({
            term: 'Hóa Kỵ',
            section: '6.1.25',
            palace: 'Phúc Đức',
            condition: `Hóa Kỵ cư trực tiếp tại Phúc Đức ${pd.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
            placementVi: describePalacePlacement(pd, ['Hóa Kỵ']),
            flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Sửu/Mùi thì nguồn đổi sang ngoại lệ thuận mục 6.1.43; nếu gặp thêm Cự Môn, Kình Dương, Đà La, Không–Kiếp hoặc Tuần/Triệt thì rơi vào các điều kiện khác; đồng thời không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.',
            meaning: `Nguồn lưu ý Hóa Kỵ tại Phúc Đức dễ đi cùng tâm lý bận lòng hoặc bất hòa trong quan hệ họ hàng.${dacNote} Một phụ tinh đơn lẻ không ấn định toàn bộ đời sống tinh thần hay tuổi thọ.`,
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.25; đối chiếu mục 3.26.',
          });
        }
      }
    }
  }

  // Wave 3 clean Bản thân rules (+13 sections, single source of truth with Server)
  const wave3Self = extractWave3BanThanRules({
    palacesByBranch: sheet.palacesByBranch,
    menh,
    than,
    phucDuc: pd,
    hourKnown: true,
    lunarYearStemVi: bundle.temporal?.pillars?.lunarYearPillar?.stemVi,
    napAmVi: sheet.napAmVi,
    lunarMonth: bundle.temporal?.lunarActive?.effectiveLunarMonth ?? bundle.temporal?.lunarActive?.lunarMonth,
    shichenBranch: bundle.effectiveShichenBranch,
  });
  for (const r of wave3Self.rules) push(toWebGroundedNote(r));

  return out;
}
