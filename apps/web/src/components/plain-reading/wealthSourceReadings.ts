import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import { extractWave3TaiDienRules, toWebWealthReading } from '../../../../../shared/tanBienWave3Rules';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
} from './groundedNote';

const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
const BRIGHT_LEVELS = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const PATTERN_SAT_BLOCKERS = [
  'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ',
] as const;

function stripTrailingPeriod(text: string): string {
  return text.replace(/\.$/, '');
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

function hasBrightMajor(palace: WebPalaceViewModel, name: string): boolean {
  if (palace.voChinhDieu) return false;
  return palace.majorStars.some((s) => s.name === name && BRIGHT_LEVELS.has(s.brightness ?? ''));
}

function evaluateWealthPhanCuc(
  palaces: readonly WebPalaceViewModel[],
  palace: WebPalaceViewModel,
  push: (note: WealthSourceReading) => void,
): void {
  const palaceLabel = palace.palaceName;
  const byIdx = (idx: number) => palaces.find((p) => p.branchIndex === ((idx % 12) + 12) % 12);

  // II.19.1.3 Kim Sán Quang Huy — Thái Dương đơn thủ Miếu địa tại Ngọ
  if (
    !palace.voChinhDieu &&
    palace.branchVi === 'Ngọ' &&
    palace.majorStars.length === 1 &&
    palace.majorStars[0]?.name === 'Thái Dương' &&
    formatBrightnessVi(palace.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(palace, ['Thiên Hình'])
  ) {
    push({
      palace: palaceLabel,
      star: 'Cách Kim Sán Quang Huy (Thái Dương Ngọ)',
      section: '19.1.3',
      reading: `Cách Phú cục Kim Sán Quang Huy tại ${palaceLabel} (Ngọ, Thái Dương đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt): nguồn ghi nhận nền tảng tích lũy minh bạch và cơ hội mở rộng nguồn lực tài chính, cơ nghiệp vững vàng. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức tài sản.`,
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.3 (L14482–14483); đối chiếu độ Miếu tại mục 3.5. Đây là diễn ý.',
      placementVi: describePalacePlacement(palace, ['Thái Dương']),
      flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thái Dương đơn thủ Miếu địa trực tiếp tại Ngọ; khác hẳn các chi khác (nhất là Tý Hãm) hoặc khi gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình'),
    });
  }

  // II.19.1.4 Nhật, Nguyệt Giáp Tài — đúng 2 tinh bàn có Nhật–Nguyệt sáng giáp Sửu (Vũ–Tham) hoặc Mùi (Thiên Phủ)
  if (!palace.voChinhDieu && isPatternClear(palace)) {
    const names = new Set(palace.majorStars.map((s) => s.name));
    const suuCase =
      palace.branchVi === 'Sửu' &&
      palace.majorStars.length === 2 &&
      names.has('Vũ Khúc') &&
      names.has('Tham Lang') &&
      (() => {
        const ty = byIdx(0);
        const dan = byIdx(2);
        return Boolean(ty && dan && hasBrightMajor(ty, 'Thái Âm') && hasBrightMajor(dan, 'Thái Dương'));
      })();
    const muiCase =
      palace.branchVi === 'Mùi' &&
      palace.majorStars.length === 1 &&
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
        palace: palaceLabel,
        star: 'Cách Nhật, Nguyệt Giáp Tài',
        section: '19.1.4',
        reading: `Cách Phú cục Nhật, Nguyệt Giáp Tài tại ${palaceLabel} (${palace.branchVi}, ${residentNames.join(' – ')} có ${flankText}, sạch sát tinh và Tuần/Triệt): nguồn ghi nhận thế hỗ trợ hai bên thuận cho việc tích lũy, giữ nền tài chính và gầy dựng cơ nghiệp lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức tài sản.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.4 (L14484–14487). Đây là diễn ý.',
        placementVi: `${stripTrailingPeriod(describePalacePlacement(palace, residentNames))}; có ${flankText}.`,
        flipConditionVi: buildFlipCondition('chỉ khớp đúng 2 cấu hình Nhật–Nguyệt đều sáng giáp cung (Sửu Vũ–Tham giáp Tý Âm + Dần Dương; Mùi Thiên Phủ giáp Ngọ Dương + Thân Âm); loại trừ hoàn toàn trường hợp Nhật–Nguyệt Hãm giáp cung (Vũ–Tham tại Mùi hoặc Thiên Phủ tại Sửu) và bị chặn khi gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ'),
      });
    }
  }

  // II.19.1.5 Nhật, Nguyệt Chiếu Bích — cung Vô Chính Diệu tại Sửu/Mùi có Nhật–Nguyệt đồng cung đối cung xung chiếu
  if (
    palace.voChinhDieu &&
    palace.majorStars.length === 0 &&
    ['Sửu', 'Mùi'].includes(palace.branchVi) &&
    isPatternClear(palace)
  ) {
    const opp = byIdx(palace.branchIndex + 6);
    if (
      opp &&
      !opp.voChinhDieu &&
      opp.majorStars.length === 2 &&
      opp.majorStars.some((s) => s.name === 'Thái Dương') &&
      opp.majorStars.some((s) => s.name === 'Thái Âm')
    ) {
      push({
        palace: palaceLabel,
        star: 'Cách Nhật, Nguyệt Chiếu Bích',
        section: '19.1.5',
        reading: `Cách Phú cục Nhật, Nguyệt Chiếu Bích tại ${palaceLabel} (${palace.branchVi}, Vô Chính Diệu được Thái Dương – Thái Âm đồng cung tại đối cung ${opp.palaceName} ${opp.branchVi} xung chiếu, sạch sát tinh và Tuần/Triệt): nguồn ghi nhận tín hiệu thuận cho khả năng gây dựng nền nhà đất và tích lũy bền bỉ. Đây là thế xung chiếu vào cung Vô Chính Diệu, không gộp với trường hợp Nhật–Nguyệt cư trực tiếp và không bảo đảm sở hữu tài sản.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.5 (L14488–14491). Đây là diễn ý.',
        placementVi: `Cung ${palaceLabel} (${palace.branchVi}, Vô Chính Diệu) có Thái Dương và Thái Âm đồng cung tại đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu`,
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi cung là Vô Chính Diệu tại Sửu/Mùi và đối cung có Thái Dương – Thái Âm đồng cung thực sự xung chiếu (không nâng sao mượn thành sao cư trực tiếp); khác với Nhật–Nguyệt đồng cung trực tiếp (mục 7.5/12.5) và bị chặn nếu cung gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ'),
      });
    }
  }
}

export interface WealthSourceReading {
  palace: string;
  star: string;
  section: string;
  reading: string;
  source: string;
  placementVi: string;
  flipConditionVi: string;
  direction?: 'steady' | 'friction' | 'undetermined';
}

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  if (palace.trangSinhLabel === name) return true;
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === name || s.sihuaTransform === name,
  );
}

function isPalaceClear(palace: WebPalaceViewModel, extraBlockers: readonly string[] = []): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    !hasResident(palace, 'Kình Dương') &&
    !hasResident(palace, 'Hóa Kỵ') &&
    !extraBlockers.some((b) => hasResident(palace, b));
}

interface WealthSoloRuleSpec {
  palace: 'Điền Trạch' | 'Tài Bạch';
  star: string;
  section: string;
  brRef: string;
  branches: readonly string[];
  brightnesses: readonly string[];
  extraBlockers?: readonly string[];
  reading: (branchVi: string, brVi: string) => string;
  flip: string;
}

const WEALTH_SOLO_EXPANSION_RULES: readonly WealthSoloRuleSpec[] = [
  // Điền Trạch (6 solo major-star rules)
  {
    palace: 'Điền Trạch',
    star: 'Tử Vi',
    section: '7.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    reading: (b) => b === 'Ngọ'
      ? 'Nguồn mô tả nền tảng chỗ ở tương đối vững vàng, tại Ngọ (Miếu) thiên về cơ hội mở rộng và vun đắp nhà đất lâu dài. Đây là diễn ý tham khảo, không bảo đảm sở hữu bất động sản.'
      : 'Nguồn mô tả Tử Vi đơn thủ tại Tý (Bình) ở mức bình thường, thiên về giữ ổn định chỗ ở vừa phải. Đây là diễn ý tham khảo, không bảo đảm sở hữu bất động sản.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) nhấn khả năng mở rộng cơ nghiệp nhà đất tốt hơn tại Tý (Bình); khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Đồng',
    section: '7.3',
    brRef: '3.3',
    branches: ['Mão', 'Dậu', 'Tỵ', 'Hợi', 'Thìn', 'Tuất'],
    brightnesses: ['Đắc', 'Hãm'],
    reading: (b) => b === 'Mão'
      ? 'Nguồn nhấn sắc thái tự tay gây dựng chỗ ở thuận lợi theo tiến trình trước khó sau dễ tại Mão (Đắc). Đây là diễn ý tham khảo, không bảo đảm sở hữu nhà đất.'
      : b === 'Dậu'
        ? 'Nguồn nêu nhịp tạo dựng chỗ ở tại Dậu (Hãm) ban đầu dễ thất thường nhưng về sau dần ổn định hơn. Đây là diễn ý tham khảo.'
        : ['Tỵ', 'Hợi'].includes(b)
          ? 'Nguồn nêu tại Tỵ/Hợi (Đắc) dễ có nhiều lần thay đổi chỗ ở hoặc giao dịch mua bán nhà đất. Đây là diễn ý tham khảo.'
          : 'Nguồn lưu ý tại Thìn/Tuất (Hãm) dễ gặp tranh chấp giấy tờ hoặc khó giữ nền sẵn, cần đặc biệt minh bạch pháp lý trước khi giao dịch. Không bảo đảm sở hữu nhà đất.',
    flip: 'phân 4 nhánh theo chi đơn thủ: Mão (Đắc), Dậu (Hãm), Tỵ/Hợi (Đắc), Thìn/Tuất (Hãm); khác hẳn khi đồng cung Thiên Lương, Thái Âm hoặc Cự Môn',
  },
  {
    palace: 'Điền Trạch',
    star: 'Vũ Khúc',
    section: '7.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Miếu'],
    reading: () => 'Nguồn đánh giá Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu) là thế thuận cho việc kế thừa hoặc tích lũy tài sản nhà đất theo hướng bền vững, càng về sau càng có cơ sở củng cố. Đây là diễn ý tham khảo, không bảo đảm sở hữu.',
    flip: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu); khác với các cặp Vũ–Phủ, Vũ–Tướng, Vũ–Tham, Vũ–Phá, Vũ–Sát',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thái Dương',
    section: '7.5',
    brRef: '3.5',
    branches: ['Thìn', 'Tỵ', 'Ngọ', 'Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Miếu', 'Vượng', 'Hãm'],
    reading: (b) => ['Thìn', 'Tỵ', 'Ngọ'].includes(b)
      ? 'Nguồn mô tả Thái Dương đơn thủ ở Thìn/Tỵ/Ngọ thường thuận ở giai đoạn đầu hoặc nền gia đình nhưng cần kế hoạch bảo toàn để không hao dần về sau. Không dự báo tài sản.'
      : 'Nguồn mô tả Thái Dương đơn thủ ở Tuất/Hợi/Tý (Hãm) có nền nhà đất ban đầu thường mỏng và thiên về tự gây dựng từng bước về sau. Không dự báo tài sản.',
    flip: 'phân cực theo chi đơn thủ: Thìn/Tỵ/Ngọ (Miếu/Vượng) khác với Tuất/Hợi/Tý (Hãm), và khác với cặp Cự–Nhật, Nhật–Lương, Nhật–Nguyệt',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thái Âm',
    section: '7.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Mão', 'Thìn', 'Tỵ'],
    brightnesses: ['Miếu', 'Hãm'],
    reading: (b) => ['Dậu', 'Tuất', 'Hợi'].includes(b)
      ? 'Nguồn xem Thái Âm đơn thủ Miếu địa tại Dậu/Tuất/Hợi là tín hiệu thuận cho khả năng tự gây dựng và tích lũy chỗ ở lâu dài. Không bảo đảm sở hữu nhà đất.'
      : 'Nguồn nêu Thái Âm đơn thủ Hãm địa tại Mão/Thìn/Tỵ khiến quá trình an cư giai đoạn đầu thường chậm hơn và đòi hỏi kỷ luật tiết kiệm bền bỉ. Không bảo đảm sở hữu nhà đất.',
    flip: 'phân cực mạnh theo độ sáng: Dậu/Tuất/Hợi (Miếu) khác với Mão/Thìn/Tỵ (Hãm), và tách riêng các cặp Đồng–Nguyệt, Cơ–Nguyệt, Nhật–Nguyệt',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Lương',
    section: '7.11',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Hãm'],
    reading: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn nhận xét Thiên Lương đơn thủ tại Tý/Ngọ có nền sẵn tương đối vững và thuận mở rộng tích lũy chỗ ở. Đây là diễn ý tham khảo.'
      : ['Sửu', 'Mùi'].includes(b)
        ? 'Nguồn nhận xét Thiên Lương đơn thủ tại Sửu/Mùi thiên về an cư vừa đủ, bình ổn và ít phải lo lắng. Đây là diễn ý tham khảo.'
        : 'Nguồn nhận xét Thiên Lương đơn thủ tại Tỵ/Hợi (Hãm) dễ có nhiều lần thay đổi chỗ ở hoặc mua bán chuyển đổi. Đây là diễn ý tham khảo.',
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu/Vượng), Sửu/Mùi (Đắc), Tỵ/Hợi (Hãm); khác với Nhật–Lương, Đồng–Lương, Cơ–Lương',
  },
  // Tài Bạch (5 solo major-star rules)
  {
    palace: 'Tài Bạch',
    star: 'Tử Vi',
    section: '12.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    reading: (b) => b === 'Ngọ'
      ? 'Nguồn mô tả Tử Vi đơn thủ tại Ngọ (Miếu) có nền tảng tài chính tích lũy và giữ của khá dồi dào. Đây là diễn ý tham khảo, không bảo đảm thu nhập.'
      : 'Nguồn mô tả Tử Vi đơn thủ tại Tý (Bình) nghiêng về mức tài chính ổn định vừa phải, tích lũy đều. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) trội hơn tại Tý (Bình); khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    palace: 'Tài Bạch',
    star: 'Thiên Phủ',
    section: '12.7',
    brRef: '3.7',
    branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    reading: (b) => ['Tỵ', 'Hợi'].includes(b)
      ? 'Nguồn xem Thiên Phủ đơn thủ tại Tỵ/Hợi (Đắc) là điểm thuận nổi bật về tích lũy và giữ của chặt chẽ, bền vững. Đây là diễn ý tham khảo, không bảo đảm tài sản.'
      : 'Nguồn xem Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu ở mức ổn định trong quản trị và giữ của, nhẹ sắc thái hơn Tỵ/Hợi. Đây là diễn ý tham khảo, không bảo đảm tài sản.',
    flip: 'Thiên Phủ đơn thủ Tỵ/Hợi (Đắc) trội hơn Sửu/Mùi/Mão/Dậu; khác hẳn các cặp Tử–Phủ, Liêm–Phủ, Vũ–Phủ; bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    palace: 'Tài Bạch',
    star: 'Thái Âm',
    section: '12.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Mão', 'Thìn', 'Tỵ'],
    brightnesses: ['Miếu', 'Hãm'],
    reading: (b) => ['Dậu', 'Tuất', 'Hợi'].includes(b)
      ? 'Nguồn xem Thái Âm đơn thủ Miếu địa tại Dậu/Tuất/Hợi là thế thuận cho khả năng kiếm tiền và tích lũy lâu dài. Không bảo đảm kết quả tài chính.'
      : 'Nguồn lưu ý Thái Âm đơn thủ Hãm địa tại Mão/Thìn/Tỵ khiến việc tạo thu nhập giai đoạn đầu thường vất vả hơn và cần tích lũy kiên trì cho giai đoạn sau. Không bảo đảm kết quả tài chính.',
    flip: 'phân cực rõ giữa Dậu/Tuất/Hợi (Miếu) và Mão/Thìn/Tỵ (Hãm); khác hẳn Đồng–Nguyệt, Cơ–Nguyệt, Nhật–Nguyệt',
  },
  {
    palace: 'Tài Bạch',
    star: 'Thiên Lương',
    section: '12.12',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Hãm'],
    reading: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn nhận xét Thiên Lương đơn thủ tại Tý/Ngọ có nền sinh kế vững và tương đối an tâm. Đây là diễn ý tham khảo.'
      : ['Sửu', 'Mùi'].includes(b)
        ? 'Nguồn nhận xét Thiên Lương đơn thủ tại Sửu/Mùi ở mức trung bình ổn định về tài chính. Đây là diễn ý tham khảo.'
        : 'Nguồn lưu ý Thiên Lương đơn thủ tại Tỵ/Hợi (Hãm) dễ phải đi xa kiếm tiền và khó giữ của nếu chi tiêu thoáng, cần siết kỷ luật ngân sách. Đây là diễn ý tham khảo.',
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu/Vượng), Sửu/Mùi (Đắc), Tỵ/Hợi (Hãm); khác với Nhật–Lương, Đồng–Lương, Cơ–Lương',
  },
  {
    palace: 'Tài Bạch',
    star: 'Phá Quân',
    section: '12.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Đắc', 'Hãm'],
    reading: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn mô tả Phá Quân đơn thủ tại Tý/Ngọ (Miếu) có phong cách tài chính quyết liệt, dám chi lớn để tạo nguồn thu lớn và khả năng thu hồi mạnh. Đây là diễn ý tham khảo.'
      : ['Thìn', 'Tuất'].includes(b)
        ? 'Nguồn mô tả Phá Quân đơn thủ tại Thìn/Tuất (Đắc) có dòng tiền lên xuống thất thường nhưng vẫn có khả năng xoay vòng và hồi phục. Đây là diễn ý tham khảo.'
        : 'Nguồn lưu ý Phá Quân đơn thủ tại Dần/Thân (Hãm) khiến thu chi dễ mất cân đối, gợi hướng phát triển tay nghề thủ công hoặc mỹ thuật. Đây là diễn ý tham khảo.',
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu), Thìn/Tuất (Đắc), Dần/Thân (Hãm); khác hẳn khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
  },
  // Wave 2B Điền Trạch solo completions (7.2, 7.6, 7.7, 7.8 Tham Lang, 7.9, 7.14) — ZERO 7.31!
  {
    palace: 'Điền Trạch',
    star: 'Liêm Trinh',
    section: '7.2',
    brRef: '3.2',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Vượng'],
    reading: () => 'Nguồn ghi nhận Liêm Trinh đơn thủ tại Dần/Thân (Vượng) thường khó dựa vào nền nhà đất sẵn có mà phải tự lao tâm gây dựng từng bước. Đây là diễn ý tham khảo, không bảo đảm sở hữu.',
    flip: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân (Vượng); khác với Liêm–Phủ Thìn/Tuất, Liêm–Phá Mão/Dậu, Liêm–Tướng Tý/Ngọ và Liêm–Sát Sửu/Mùi',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Cơ',
    section: '7.6',
    brRef: '3.6',
    branches: ['Tỵ', 'Ngọ', 'Mùi', 'Hợi', 'Tý', 'Sửu'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    reading: (b) => ['Tỵ', 'Ngọ', 'Mùi'].includes(b)
      ? 'Nguồn nhận xét Thiên Cơ đơn thủ tại Tỵ/Ngọ/Mùi thuận cho việc tự tay tính toán và từng bước gây dựng chỗ ở ổn định. Đây là diễn ý tham khảo.'
      : 'Nguồn nhận xét Thiên Cơ đơn thủ tại Hợi/Tý/Sửu ở mức bình ổn vừa phải, thiên về tích lũy từ từ và có thể đổi nơi ở vài lần. Đây là diễn ý tham khảo.',
    flip: 'phân tách Tỵ/Ngọ/Mùi với Hợi/Tý/Sửu; khác hẳn cặp Cơ–Lương Thìn/Tuất, Cơ–Cự Mão/Dậu và Cơ–Nguyệt Dần/Thân',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Phủ',
    section: '7.7',
    brRef: '3.7',
    branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    reading: () => 'Nguồn ghi nhận Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu mang sắc thái bình ổn trong việc giữ gìn và quản lý chỗ ở, hạn chế xáo trộn lớn. Đây là diễn ý tham khảo, không bảo đảm tài sản.',
    flip: 'chỉ áp dụng cho Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu (tách riêng lỗi in L9315 và cặp Tử–Phủ, Liêm–Phủ, Vũ–Phủ); bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    palace: 'Điền Trạch',
    star: 'Tham Lang',
    section: '7.8',
    brRef: '3.9',
    branches: ['Thìn', 'Tuất', 'Dần', 'Thân', 'Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    reading: (b) => ['Thìn', 'Tuất'].includes(b)
      ? 'Nguồn mô tả Tham Lang đơn thủ tại Thìn/Tuất (Vượng) tuy thường rời nền cũ nhưng về sau có dư địa tự gây dựng và mở rộng chỗ ở khá thuận. Đây là diễn ý tham khảo.'
      : 'Nguồn mô tả Tham Lang đơn thủ tại Dần/Thân/Tý/Ngọ khó trông vào thừa kế sẵn, cần kiên trì tự tích lũy từng bước cho chỗ ở lâu dài. Đây là diễn ý tham khảo.',
    flip: 'phân biệt Tham Lang đơn thủ Thìn/Tuất (Vượng) với Dần/Thân/Tý/Ngọ; khác hẳn cặp Vũ–Tham Sửu/Mùi và tách riêng mục 7.8 Thái Âm',
  },
  {
    palace: 'Điền Trạch',
    star: 'Cự Môn',
    section: '7.9',
    brRef: '3.10',
    branches: ['Hợi', 'Tý', 'Ngọ', 'Tỵ', 'Thìn', 'Tuất'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    reading: (b) => ['Hợi', 'Tý', 'Ngọ'].includes(b)
      ? 'Nguồn ghi nhận Cự Môn đơn thủ sáng tại Hợi/Tý/Ngọ thuận cho việc tự lập gây dựng chỗ ở, về sau ổn định dần; vẫn nên minh bạch giấy tờ giao dịch. Đây là diễn ý tham khảo.'
      : 'Nguồn lưu ý Cự Môn đơn thủ Hãm tại Tỵ/Thìn/Tuất dễ phát sinh vướng mắc giấy tờ hoặc tranh luận chuyện nhà đất, cần đặc biệt cẩn trọng hợp đồng pháp lý. Đây là diễn ý tham khảo.',
    flip: 'phân cực Cự Môn đơn thủ sáng Hợi/Tý/Ngọ (Vượng/Đắc) với Hãm Tỵ/Thìn/Tuất; khác hẳn khi đồng cung Thái Dương, Thiên Cơ hay Thiên Đồng',
  },
  {
    palace: 'Điền Trạch',
    star: 'Phá Quân',
    section: '7.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Đắc', 'Hãm'],
    reading: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn nhận xét Phá Quân đơn thủ tại Tý/Ngọ (Miếu) có khả năng mua tậu nhanh nhưng cần giữ kỷ luật quản lý để bảo toàn bền vững về sau. Đây là diễn ý tham khảo.'
      : ['Thìn', 'Tuất'].includes(b)
        ? 'Nguồn nhận xét Phá Quân đơn thủ tại Thìn/Tuất (Đắc) thường có nhịp thay đổi chỗ ở trước khi tự dựng nền ổn định hơn về sau. Đây là diễn ý tham khảo.'
        : 'Nguồn lưu ý Phá Quân đơn thủ tại Dần/Thân (Hãm) khiến nền nhà đất ban đầu mỏng và dễ phải dời đổi nhiều lần nếu chưa có kế hoạch dài hạn. Đây là diễn ý tham khảo.',
    flip: 'phân 3 cực đơn thủ: Tý/Ngọ (Miếu), Thìn/Tuất (Đắc), Dần/Thân (Hãm); khác hẳn khi đồng cung Tử Vi, Liêm Trinh hay Vũ Khúc',
  },
  // Wave 2B Tài Bạch solo completions (12.9, 12.10)
  {
    palace: 'Tài Bạch',
    star: 'Tham Lang',
    section: '12.9',
    brRef: '3.9',
    branches: ['Thìn', 'Tuất', 'Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Hãm'],
    reading: (b) => ['Thìn', 'Tuất'].includes(b)
      ? 'Nguồn đánh giá Tham Lang đơn thủ tại Thìn/Tuất (Vượng) nhạy bén với cơ hội tạo dòng tiền nhanh và càng về sau nền tảng tài chính càng vững hơn. Đây là diễn ý tham khảo, không bảo đảm thu nhập.'
      : 'Nguồn lưu ý Tham Lang đơn thủ tại Tý/Ngọ (Hãm) dễ chi tiêu phóng tay hoặc biến động nguồn thu nếu thiếu ngân sách cố định. Đây là diễn ý tham khảo.',
    flip: 'phân cực Tham Lang đơn thủ Thìn/Tuất (Vượng) với Tý/Ngọ (Hãm); chặn hoàn toàn nhánh Liêm–Tham rủi ro pháp lý L12107–12109 và tách riêng cặp Vũ–Tham',
  },
  {
    palace: 'Tài Bạch',
    star: 'Cự Môn',
    section: '12.10',
    brRef: '3.10',
    branches: ['Hợi', 'Tý', 'Ngọ', 'Tỵ', 'Thìn', 'Tuất'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    reading: (b) => ['Hợi', 'Tý', 'Ngọ'].includes(b)
      ? 'Nguồn ghi nhận Cự Môn đơn thủ sáng tại Hợi/Tý/Ngọ có khả năng tự lập tạo nguồn thu nhanh nhờ lập luận và năng lực cạnh tranh. Đây là diễn ý tham khảo.'
      : 'Nguồn lưu ý Cự Môn đơn thủ Hãm tại Tỵ/Thìn/Tuất khiến dòng tiền dễ gặp trắc trở hoặc tranh cãi quyền lợi, cần rạch ròi chứng từ và thỏa thuận tài chính. Đây là diễn ý tham khảo.',
    flip: 'phân cực Cự Môn đơn thủ sáng Hợi/Tý/Ngọ (Vượng/Đắc) với Hãm Tỵ/Thìn/Tuất; khác hẳn khi đồng cung Thái Dương, Thiên Cơ hay Thiên Đồng',
  },
];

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

      // Expanded Tài Bạch solo major-star rules (12.1, 12.7, 12.8, 12.12, 12.14)
      if (majors.length === 1) {
        const res = majors[0]!;
        const brVi = formatBrightnessVi(res.brightness);
        if (brVi) {
          const solo = WEALTH_SOLO_EXPANSION_RULES.find(
            (r) =>
              r.palace === 'Tài Bạch' &&
              r.star === res.name &&
              r.branches.includes(taiBach.branchVi) &&
              r.brightnesses.includes(brVi) &&
              !(r.extraBlockers?.some((b) => hasResident(taiBach, b))),
          );
          if (solo) {
            push({
              palace: 'Tài Bạch',
              star: solo.star,
              section: solo.section,
              reading: solo.reading(taiBach.branchVi, brVi),
              source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${solo.section}; đối chiếu độ ${brVi} tại mục ${solo.brRef}. Đây là diễn ý.`,
              placementVi: describePalacePlacement(taiBach, [solo.star]),
              flipConditionVi: buildFlipCondition(solo.flip),
            });
          }
        }
      }

      // Expanded Tài Bạch non-overlapping solo+pair rules (12.2, 12.3, 12.4, 12.6)
      // II.12.2 Liêm Trinh: solo Dần/Thân (Vượng) OR Liêm–Phủ Thìn/Tuất
      if (
        (majors.length === 1 && majors[0]?.name === 'Liêm Trinh' && ['Dần', 'Thân'].includes(taiBach.branchVi) && formatBrightnessVi(majors[0].brightness) === 'Vượng') ||
        (majors.length === 2 && majorNames.has('Liêm Trinh') && majorNames.has('Thiên Phủ') && ['Thìn', 'Tuất'].includes(taiBach.branchVi))
      ) {
        const isPair = majors.length === 2;
        push({
          palace: 'Tài Bạch',
          star: isPair ? 'Liêm Trinh – Thiên Phủ' : 'Liêm Trinh',
          section: '12.2',
          reading: isPair
            ? 'Nguồn mô tả cặp Liêm Trinh – Thiên Phủ tại Thìn/Tuất nhấn vào năng lực quản lý tài chính và giữ của bài bản, bền vững. Đây là diễn ý tham khảo.'
            : 'Nguồn mô tả Liêm Trinh độc thủ ở Dần/Thân tạo nguồn thu trong môi trường cạnh tranh cao, tiến chậm nhưng vững. Đây là diễn ý tham khảo.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.2${isPair ? ': Liêm Trinh và Thiên Phủ đồng cung Tài Bạch' : '; đối chiếu độ Vượng tại mục 3.2'}. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, isPair ? ['Liêm Trinh', 'Thiên Phủ'] : ['Liêm Trinh']),
          flipConditionVi: buildFlipCondition('tách 2 nhánh rõ: độc thủ Dần/Thân (Vượng) và Liêm–Phủ Thìn/Tuất; khác hẳn Liêm–Sát, Liêm–Tướng, Liêm–Phá và loại trừ Liêm–Tham theo rào chắn an toàn'),
        });
      }

      // II.12.3 Thiên Đồng: solo Mão/Dậu/Tỵ/Hợi/Thìn/Tuất OR Đồng–Âm Tý OR Đồng–Lương Dần/Thân
      const dongSolo = majors.length === 1 && majors[0]?.name === 'Thiên Đồng' && ['Mão', 'Dậu', 'Tỵ', 'Hợi', 'Thìn', 'Tuất'].includes(taiBach.branchVi);
      const dongAmTy = majors.length === 2 && majorNames.has('Thiên Đồng') && majorNames.has('Thái Âm') && taiBach.branchVi === 'Tý';
      const dongLuong = majors.length === 2 && majorNames.has('Thiên Đồng') && majorNames.has('Thiên Lương') && ['Dần', 'Thân'].includes(taiBach.branchVi);
      if (dongSolo || dongAmTy || dongLuong) {
        const stars = dongAmTy ? ['Thiên Đồng', 'Thái Âm'] : dongLuong ? ['Thiên Đồng', 'Thiên Lương'] : ['Thiên Đồng'];
        const reading = dongLuong
          ? 'Nguồn ghi nhận cặp Thiên Đồng – Thiên Lương tại Dần/Thân có nền tự gây dựng và hướng kinh doanh phát triển dần bền vững. Đây là diễn ý tham khảo.'
          : dongAmTy || taiBach.branchVi === 'Mão'
            ? 'Nguồn ghi nhận Thiên Đồng tại vị trí này có cơ sở tự lập tay trắng và tích lũy tài chính bền dần theo thời gian. Đây là diễn ý tham khảo.'
            : taiBach.branchVi === 'Dậu'
              ? 'Nguồn lưu ý Thiên Đồng đơn thủ tại Dậu (Hãm) khiến dòng tiền dễ tụ tán thất thường nếu thiếu kế hoạch tích lũy. Đây là diễn ý tham khảo.'
              : ['Tỵ', 'Hợi'].includes(taiBach.branchVi)
                ? 'Nguồn nêu Thiên Đồng tại Tỵ/Hợi gắn với việc di chuyển tạo thu nhập nhưng dễ chi thoáng, cần kỷ luật giữ quỹ dự phòng. Đây là diễn ý tham khảo.'
                : 'Nguồn lưu ý Thiên Đồng tại Thìn/Tuất (Hãm) dễ chịu áp lực căng thẳng tài chính nếu thiếu kế hoạch dự phòng dài hạn. Đây là diễn ý tham khảo.';
        push({
          palace: 'Tài Bạch',
          star: stars.join(' – '),
          section: '12.3',
          reading,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.3; đối chiếu độ sáng tại mục 3.3. Đây là diễn ý.',
          placementVi: describePalacePlacement(taiBach, stars),
          flipConditionVi: buildFlipCondition('tách rõ Mão / Đồng–Nguyệt Tý / Đồng–Lương Dần–Thân khác hẳn Dậu, Tỵ/Hợi, Thìn/Tuất, và tách khỏi Đồng–Cự Sửu/Mùi'),
        });
      }

      // II.12.4 Vũ Khúc: solo Thìn/Tuất (Miếu) OR Vũ–Phá Tỵ/Hợi (Hãm)
      const vuSolo = majors.length === 1 && majors[0]?.name === 'Vũ Khúc' && ['Thìn', 'Tuất'].includes(taiBach.branchVi) && formatBrightnessVi(majors[0].brightness) === 'Miếu';
      const vuPha = majors.length === 2 && majorNames.has('Vũ Khúc') && majorNames.has('Phá Quân') && ['Tỵ', 'Hợi'].includes(taiBach.branchVi);
      if (vuSolo || vuPha) {
        const stars = vuPha ? ['Vũ Khúc', 'Phá Quân'] : ['Vũ Khúc'];
        push({
          palace: 'Tài Bạch',
          star: stars.join(' – '),
          section: '12.4',
          reading: vuSolo
            ? 'Nguồn đánh giá Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu) là thế rất thuận cho khả năng tạo lập và quản trị tài chính vững mạnh. Đây là diễn ý tham khảo.'
            : 'Nguồn mô tả cặp Vũ Khúc – Phá Quân tại Tỵ/Hợi có dòng tiền luân chuyển nhanh, giai đoạn đầu khó đọng tiền nhưng hợp hướng kỹ thuật hoặc thương mại để xây nền về sau. Đây là diễn ý tham khảo.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.4${vuPha ? ': Vũ Khúc và Phá Quân đồng cung Tài Bạch' : '; đối chiếu độ Miếu tại mục 3.4'}. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, stars),
          flipConditionVi: buildFlipCondition('tách 2 nhánh ngoài Vũ–Phủ, Vũ–Tham, Vũ–Tướng, Vũ–Sát: đơn thủ Thìn/Tuất (Miếu) và Vũ–Phá Tỵ/Hợi (Hãm)'),
        });
      }

      // II.12.6 Thiên Cơ: solo Tỵ/Ngọ/Mùi or Hợi/Tý/Sửu OR Cơ–Nguyệt Thân/Dần
      const coSolo = majors.length === 1 && majors[0]?.name === 'Thiên Cơ' && ['Tỵ', 'Ngọ', 'Mùi', 'Hợi', 'Tý', 'Sửu'].includes(taiBach.branchVi);
      const coNguyet = majors.length === 2 && majorNames.has('Thiên Cơ') && majorNames.has('Thái Âm') && ['Thân', 'Dần'].includes(taiBach.branchVi);
      if (coSolo || coNguyet) {
        const stars = coNguyet ? ['Thiên Cơ', 'Thái Âm'] : ['Thiên Cơ'];
        const favorable = (coSolo && ['Tỵ', 'Ngọ', 'Mùi'].includes(taiBach.branchVi)) || (coNguyet && taiBach.branchVi === 'Thân');
        push({
          palace: 'Tài Bạch',
          star: stars.join(' – '),
          section: '12.6',
          reading: favorable
            ? 'Nguồn mô tả thế Thiên Cơ này tại Tài Bạch có nền tảng tự gây dựng tài chính khá thuận nhờ tư duy linh hoạt và kế hoạch rõ ràng. Đây là diễn ý tham khảo.'
            : 'Nguồn lưu ý tại vị trí này tiến độ tạo nguồn thu thường chậm và có nhịp lên xuống thất thường hơn, đòi hỏi kiên trì tích lũy chuyên môn. Đây là diễn ý tham khảo.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.6; đối chiếu độ sáng tại mục 3.6. Đây là diễn ý.',
          placementVi: describePalacePlacement(taiBach, stars),
          flipConditionVi: buildFlipCondition('tách rõ đơn thủ Tỵ/Ngọ/Mùi và Cơ–Nguyệt Thân khác với Hợi/Tý/Sửu và Cơ–Nguyệt Dần, cũng tách khỏi Cơ–Lương và Cơ–Cự'),
        });
      }
    }

    // II.12.5 Thái Dương tại Tài Bạch (Dần–Ngọ sáng, Thân–Tý Hãm, và Nhật–Nguyệt Sửu/Mùi kèm ngoại lệ Tuần/Triệt/Kỵ)
    if (!taiBach.voChinhDieu && !hasResident(taiBach, 'Kình Dương')) {
      const td = majors.find((s) => s.name === 'Thái Dương');
      if (td) {
        const hasKy = hasResident(taiBach, 'Hóa Kỵ');
        const hasTT = Boolean(taiBach.tuanTrung || taiBach.trietLo);
        const isNhatNguyet = ['Sửu', 'Mùi'].includes(taiBach.branchVi) && majorNames.has('Thái Âm');
        if (isNhatNguyet) {
          const flipActive = hasKy || hasTT;
          push({
            palace: 'Tài Bạch',
            star: 'Thái Dương – Thái Âm',
            section: '12.5',
            reading: flipActive
              ? 'Ngoại lệ đảo chiều tại Tài Bạch: cặp Thái Dương – Thái Âm tại Sửu/Mùi gặp Hóa Kỵ hoặc Tuần/Triệt án ngữ, nguồn ghi nhận nhịp trước ít sau nhiều và có cơ chế chế hóa giúp dễ tích lũy hơn về sau. Đây là diễn ý tham khảo.'
              : 'Nguồn mô tả cặp Thái Dương – Thái Âm tại Sửu/Mùi có nhịp tài chính trước ít sau nhiều, tích lũy bền dần theo chu kỳ dài hạn. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.5; đối chiếu cơ chế chế hóa mục 3.26. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, flipActive && hasKy ? ['Thái Dương', 'Thái Âm', 'Hóa Kỵ'] : ['Thái Dương', 'Thái Âm']),
            flipConditionVi: 'Điều kiện làm đổi lời luận: cặp Nhật–Nguyệt tại Sửu/Mùi có cơ chế đảo chiều riêng khi gặp Hóa Kỵ đồng cung hoặc Tuần/Triệt án ngữ (không rơi vào tán tài mục 12.23); khác với Thái Dương ở Dần–Ngọ (sáng, bị chặn khi gặp Tuần/Triệt/Kỵ) hoặc Thân–Tý (Hãm); bị chặn nếu có Kình Dương, sao mượn, thiếu giờ sinh hoặc đổi phái.',
          });
        } else if (
          ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ'].includes(taiBach.branchVi) &&
          BRIGHT_LEVELS.has(td.brightness ?? '') &&
          !hasTT &&
          !hasKy
        ) {
          push({
            palace: 'Tài Bạch',
            star: 'Thái Dương',
            section: '12.5',
            reading: 'Nguồn nhận xét Thái Dương sáng tại Dần–Ngọ ở Tài Bạch thuận cho khả năng tạo nguồn thu minh bạch và rõ ràng. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.5; đối chiếu độ sáng tại mục 3.5. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thái Dương']),
            flipConditionVi: buildFlipCondition('Thái Dương sáng tại Dần–Ngọ khác với Hãm địa Thân–Tý và khác cặp Nhật–Nguyệt Sửu/Mùi'),
          });
        } else if (['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý'].includes(taiBach.branchVi) && !hasKy) {
          push({
            palace: 'Tài Bạch',
            star: 'Thái Dương',
            section: '12.5',
            reading: hasTT
              ? 'Thái Dương ở vị trí Hãm tại Thân–Tý gặp Tuần/Triệt án ngữ (cơ chế phản sáng mục 3.5): nguồn ghi nhận dù giai đoạn đầu phải tự xoay xở vất vả nhưng về sau có cơ sở ổn định dần. Đây là diễn ý tham khảo.'
              : 'Nguồn lưu ý Thái Dương Hãm địa tại Thân–Tý thường phải vất vả xoay xở giai đoạn đầu trước khi dòng tiền ổn định hơn về sau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.5; đối chiếu độ Hãm tại mục 3.5. Đây là diễn ý.',
            placementVi: describePalacePlacement(taiBach, ['Thái Dương']),
            flipConditionVi: 'Điều kiện làm đổi lời luận: Thái Dương Hãm tại Thân–Tý khác hẳn Dần–Ngọ sáng và cặp Nhật–Nguyệt Sửu/Mùi; gặp Tuần/Triệt tạo cơ chế phản sáng, còn gặp Kình Dương hoặc Hóa Kỵ thì bị chặn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
          });
        }
      }
    }

    // II.12.39 Lộc Tồn (hoặc Hóa Lộc) – Thiên Mã đồng cung Tài Bạch (Tứ Sinh, chặn Song Hao & Không–Kiếp)
    if (
      clear &&
      ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(taiBach.branchVi) &&
      hasResident(taiBach, 'Thiên Mã') &&
      (hasResident(taiBach, 'Lộc Tồn') || hasResident(taiBach, 'Hóa Lộc')) &&
      !['Đại Hao', 'Tiểu Hao', 'Địa Không', 'Địa Kiếp'].some((b) => hasResident(taiBach, b))
    ) {
      const locName = hasResident(taiBach, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
      push({
        palace: 'Tài Bạch',
        star: `${locName} – Thiên Mã`,
        section: '12.39',
        reading: 'Nguồn xem tổ hợp Lộc – Mã đồng cung tại Tài Bạch là tín hiệu thuận cho khả năng nắm bắt cơ hội thương mại, giao dịch hoặc dòng tiền gắn với sự di chuyển và mở rộng thị trường. Đây là diễn ý tham khảo, không bảo đảm giàu có.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.39: ${locName} và Thiên Mã đồng cung Tài Bạch. Đây là diễn ý.`,
        placementVi: describePalacePlacement(taiBach, [locName, 'Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Lộc Tồn hoặc Hóa Lộc cùng Thiên Mã cư trực tiếp tại Tứ Sinh (Dần/Thân/Tỵ/Hợi) và không gặp Đại Hao, Tiểu Hao (mục 12.41), Địa Không, Địa Kiếp (mục 12.43)'),
      });
    }

    // Wave 2B Tài Bạch clean auxiliary & combo rules (12.19, 12.22, 12.25, 12.28, 12.41, 12.43, 12.49)
    if (clear) {
      const kvStar = hasResident(taiBach, 'Thiên Khôi') ? 'Thiên Khôi' : hasResident(taiBach, 'Thiên Việt') ? 'Thiên Việt' : null;
      if (kvStar) {
        push({
          palace: 'Tài Bạch',
          star: kvStar,
          section: '12.19',
          reading: 'Nguồn ghi nhận dấu hiệu thuận trong việc tạo thu nhập và dễ gặp người tin cậy hỗ trợ hoặc giới thiệu cơ hội tài chính. Một phụ tinh đơn lẻ không bảo đảm kết quả.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.19 (L12269–12272): ${kvStar} cư Tài Bạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, [kvStar]),
          flipConditionVi: buildFlipCondition('kích hoạt khi Thiên Khôi hoặc Thiên Việt cư trực tiếp tại Tài Bạch (hai sao không bao giờ đồng cung) và sạch Tuần/Triệt/Kình/Kỵ'),
        });
      }

      const kqStars = (['Hóa Khoa', 'Hóa Quyền'] as const).filter((h) => hasResident(taiBach, h));
      if (kqStars.length > 0) {
        const hosts = kqStars.map((h) => {
          const hit = [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
          return hit?.name ?? h;
        });
        push({
          palace: 'Tài Bạch',
          star: kqStars.join(' – '),
          section: '12.22',
          reading: 'Nguồn ghi nhận khả năng mở rộng nguồn thu dựa trên uy tín chuyên môn hoặc năng lực quản trị chủ động, dễ nhận thêm sự tin tưởng trong hợp tác. Đây là diễn ý tham khảo theo hóa tinh.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.22 (L12285–12290): ${kqStars.join(' và ')} cư Tài Bạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, [...new Set(hosts)]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Khoa hoặc Hóa Quyền cư trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình/Kỵ'),
        });
      }

      const cqTb = hasResident(taiBach, 'Cô Thần') ? 'Cô Thần' : hasResident(taiBach, 'Quả Tú') ? 'Quả Tú' : null;
      if (cqTb) {
        push({
          palace: 'Tài Bạch',
          star: cqTb,
          section: '12.25',
          reading: 'Nguồn ghi nhận khuynh hướng chi tiêu chắt chiu, chặt chẽ và có ý thức giữ gìn khoản tích lũy cá nhân khá cao. Đây là nét tham khảo trung tính theo một phụ tinh.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.25 (L12299–12302): ${cqTb} cư Tài Bạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, [cqTb]),
          flipConditionVi: buildFlipCondition('áp dụng khi Cô Thần hoặc Quả Tú cư trực tiếp tại Tài Bạch (hai sao luôn cách nhau 4 cung, không đồng cung) và sạch Tuần/Triệt/Kình/Kỵ'),
        });
      }

      const qqTb = hasResident(taiBach, 'Ân Quang') ? 'Ân Quang' : hasResident(taiBach, 'Thiên Quý') ? 'Thiên Quý' : null;
      if (qqTb) {
        push({
          palace: 'Tài Bạch',
          star: qqTb,
          section: '12.28',
          reading: 'Nguồn ghi nhận tín hiệu thuận về khả năng nhận hỗ trợ tài chính hoặc sự nâng đỡ từ gia đình và người quen khi cần thiết. Đây là diễn ý tham khảo theo một phụ tinh.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.28 (L12319–12322): ${qqTb} cư Tài Bạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, [qqTb]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Ân Quang hoặc Thiên Quý cư trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình/Kỵ'),
        });
      }

      if (hasResident(taiBach, 'Thái Tuế') && (hasResident(taiBach, 'Lộc Tồn') || hasResident(taiBach, 'Hóa Lộc'))) {
        const locStar = hasResident(taiBach, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
        const locHost = locStar === 'Hóa Lộc'
          ? [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
          : 'Lộc Tồn';
        push({
          palace: 'Tài Bạch',
          star: `Thái Tuế – ${locStar}`,
          section: '12.49',
          reading: 'Nguồn ghi nhận tổ hợp Thái Tuế đồng cung Lộc tại Tài Bạch thuận cho khả năng lập luận, giao dịch minh bạch và mở rộng nguồn thu theo đúng nguyên tắc. Đây là diễn ý tham khảo.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.49 (L12427–12432): Thái Tuế và ${locStar} đồng cung Tài Bạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(taiBach, [...new Set(['Thái Tuế', locHost])]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thái Tuế đồng cung Lộc Tồn hoặc Hóa Lộc trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình/Kỵ (nếu hội Đà La + Hóa Kỵ chuyển sang lưu ý tranh chấp mục 12.50)'),
        });
      }
    }

    // II.12.41 Hóa Lộc + Đại Hao / Tiểu Hao đồng cung Tài Bạch (guarded !tuanTrung && !trietLo)
    if (
      !taiBach.tuanTrung &&
      !taiBach.trietLo &&
      hasResident(taiBach, 'Hóa Lộc') &&
      (hasResident(taiBach, 'Đại Hao') || hasResident(taiBach, 'Tiểu Hao'))
    ) {
      const haoStar = hasResident(taiBach, 'Đại Hao') ? 'Đại Hao' : 'Tiểu Hao';
      const locHost = [...taiBach.majorStars, ...taiBach.minorStars].find(
        (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
      )?.name ?? 'Hóa Lộc';
      push({
        palace: 'Tài Bạch',
        star: `Hóa Lộc – ${haoStar}`,
        section: '12.41',
        reading: 'Nguồn lưu ý Hóa Lộc đồng cung sao Hao tại Tài Bạch khiến tiền bạc vào nhanh nhưng cũng dễ ra nhanh theo các khoản chi phát sinh, cần tách quỹ tiết kiệm cố định ngay khi có thu nhập. Đây là điểm nhắc quản trị chi tiêu.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.41 (L12385–12390): Hóa Lộc và ${haoStar} đồng cung Tài Bạch. Đây là diễn ý.`,
        placementVi: describePalacePlacement(taiBach, [...new Set([locHost, haoStar])]),
        flipConditionVi: buildFlipCondition('chỉ khả thi với Hóa Lộc đồng cung Đại Hao hoặc Tiểu Hao trực tiếp tại Tài Bạch (Lộc Tồn không đồng cung Song Hao trong vòng Bác Sỹ); bị chặn khi gặp Tuần/Triệt', ['Kình Dương', 'Hóa Kỵ']),
      });
    }

    // II.12.43 Lộc Tồn / Hóa Lộc + Địa Không / Địa Kiếp đồng cung Tài Bạch (guarded !tuanTrung && !trietLo)
    if (
      !taiBach.tuanTrung &&
      !taiBach.trietLo &&
      (hasResident(taiBach, 'Lộc Tồn') || hasResident(taiBach, 'Hóa Lộc')) &&
      (hasResident(taiBach, 'Địa Không') || hasResident(taiBach, 'Địa Kiếp'))
    ) {
      const locStar = hasResident(taiBach, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
      const locHost = locStar === 'Hóa Lộc'
        ? [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
        : 'Lộc Tồn';
      const kkStars = [
        ...(hasResident(taiBach, 'Địa Không') ? ['Địa Không'] : []),
        ...(hasResident(taiBach, 'Địa Kiếp') ? ['Địa Kiếp'] : []),
      ];
      push({
        palace: 'Tài Bạch',
        star: `${locStar} – ${kkStars.join('/')}`,
        section: '12.43',
        reading: 'Nguồn lưu ý Lộc đồng cung Địa Không hoặc Địa Kiếp tại Tài Bạch dễ gây biến động dòng tiền và hao hụt ngoài dự tính nếu đầu tư mạo hiểm thiếu phòng vệ. Đây là cảnh báo quản trị rủi ro tài chính, không gán nhãn tính cách.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.43 (L12395–12398): ${locStar} đồng cung ${kkStars.join(' và ')} tại Tài Bạch. Đây là diễn ý.`,
        placementVi: describePalacePlacement(taiBach, [...new Set([locHost, ...kkStars])]),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Lộc Tồn hoặc Hóa Lộc đồng cung trực tiếp Địa Không hoặc Địa Kiếp tại Tài Bạch; bị chặn khi gặp Tuần/Triệt', ['Kình Dương', 'Hóa Kỵ']),
      });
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

      // Reviewed pairReadings for Điền Trạch (9 pairs, zero duplication) + Wave 2B pairs (7.2 Liêm–Phủ Thìn/Tuất, Liêm–Phá Mão/Dậu)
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
        } else if (majorNames.has('Liêm Trinh') && majorNames.has('Thiên Phủ') && ['Thìn', 'Tuất'].includes(dienTrach.branchVi)) {
          push({
            palace: 'Điền Trạch',
            star: 'Liêm Trinh – Thiên Phủ',
            section: '7.2',
            reading: 'Nguồn ghi nhận cặp Liêm Trinh – Thiên Phủ đồng cung tại Thìn/Tuất có cơ sở vững trong việc giữ gìn nền tảng nhà đất và từng bước tích lũy chỗ ở ổn định. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.2 (L9187): Liêm Trinh và Thiên Phủ đồng cung Điền Trạch. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Liêm Trinh', 'Thiên Phủ']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Phủ cùng cư trực tiếp tại Thìn/Tuất; khác với Liêm đơn thủ, Liêm–Phá, Liêm–Tướng, Liêm–Sát'),
          });
        } else if (majorNames.has('Liêm Trinh') && majorNames.has('Phá Quân') && ['Mão', 'Dậu'].includes(dienTrach.branchVi)) {
          push({
            palace: 'Điền Trạch',
            star: 'Liêm Trinh – Phá Quân',
            section: '7.2',
            reading: 'Nguồn nhận xét cặp Liêm Trinh – Phá Quân đồng cung tại Mão/Dậu thường khó hưởng sẵn nền cũ, có nhịp đổi dời nơi ở trước khi tự ổn định về sau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.2 (L9199): Liêm Trinh và Phá Quân đồng cung Điền Trạch. Đây là diễn ý.',
            placementVi: describePalacePlacement(dienTrach, ['Liêm Trinh', 'Phá Quân']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Phá Quân cùng cư trực tiếp tại Mão/Dậu; khác với Liêm–Phủ Thìn/Tuất hay Liêm đơn thủ Dần/Thân'),
          });
        }
      }

      // Expanded Điền Trạch solo major-star rules (7.1–7.11, 7.14)
      if (majors.length === 1) {
        const res = majors[0]!;
        const brVi = formatBrightnessVi(res.brightness);
        if (brVi) {
          const solo = WEALTH_SOLO_EXPANSION_RULES.find(
            (r) =>
              r.palace === 'Điền Trạch' &&
              r.star === res.name &&
              r.branches.includes(dienTrach.branchVi) &&
              r.brightnesses.includes(brVi) &&
              !(r.extraBlockers?.some((b) => hasResident(dienTrach, b))),
          );
          if (solo) {
            push({
              palace: 'Điền Trạch',
              star: solo.star,
              section: solo.section,
              reading: solo.reading(dienTrach.branchVi, brVi),
              source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${solo.section}; đối chiếu độ ${brVi} tại mục ${solo.brRef}. Đây là diễn ý.`,
              placementVi: describePalacePlacement(dienTrach, [solo.star]),
              flipConditionVi: buildFlipCondition(solo.flip),
            });
          }
        }
      }
    }

    // II.7.26 Thiên Mã Điền Trạch (Tứ Sinh, clean palace)
    if (clear && ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(dienTrach.branchVi) && hasResident(dienTrach, 'Thiên Mã')) {
      push({
        palace: 'Điền Trạch',
        star: 'Thiên Mã',
        section: '7.26',
        reading: 'Nguồn liên hệ Thiên Mã tại Điền Trạch với xu hướng tạo lập hoặc mua tậu chỗ ở cách xa quê quán ban đầu. Đây là diễn ý theo một phụ tinh, không bảo đảm sở hữu nhà đất.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.26: Thiên Mã cư Điền Trạch. Đây là diễn ý.',
        placementVi: describePalacePlacement(dienTrach, ['Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Mã cư trực tiếp tại Điền Trạch (Tứ Sinh Dần/Thân/Tỵ/Hợi); đổi sang ý khác nếu ở Tài Bạch (12.24) hay Phúc Đức (6.1.29)'),
      });
    }

    // II.7.29 Cô Thần hoặc Quả Tú Điền Trạch (always 4 palaces apart, never co-resident)
    if (clear) {
      const cqStar = hasResident(dienTrach, 'Cô Thần')
        ? 'Cô Thần'
        : hasResident(dienTrach, 'Quả Tú')
          ? 'Quả Tú'
          : null;
      if (cqStar) {
        push({
          palace: 'Điền Trạch',
          star: cqStar,
          section: '7.29',
          reading: 'Nguồn ghi nhận khuynh hướng giữ chỗ ở bền vững, ít muốn bán đi hoặc xáo trộn nền nhà đất đã gầy dựng. Đây là nét tham khảo theo một phụ tinh, không bảo đảm tài sản.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.29: ${cqStar} cư Điền Trạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(dienTrach, [cqStar]),
          flipConditionVi: buildFlipCondition('áp dụng khi Cô Thần hoặc Quả Tú cư trực tiếp tại Điền Trạch (hai sao luôn cách nhau 4 cung ở tam hợp, không đồng cung)'),
        });
      }

      // Wave 2B Điền Trạch clean auxiliary rules (7.23 Hóa Lộc/Hóa Khoa, 7.24 Hóa Quyền, 7.30 Ân Quang/Thiên Quý — ZERO 7.31!)
      const lkDt = (['Hóa Lộc', 'Hóa Khoa'] as const).filter((h) => hasResident(dienTrach, h));
      if (lkDt.length > 0) {
        const hosts = lkDt.map((h) => {
          const hit = [...dienTrach.majorStars, ...dienTrach.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
          return hit?.name ?? h;
        });
        push({
          palace: 'Điền Trạch',
          star: lkDt.join(' – '),
          section: '7.23',
          reading: 'Nguồn ghi nhận tín hiệu thuận cho việc cải thiện, mở rộng không gian sống và giữ nền nhà cửa gọn gàng, sáng sủa. Một hóa tinh đơn lẻ không bảo đảm sở hữu bất động sản.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.23 (L9577–9580): ${lkDt.join(' và ')} cư Điền Trạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(dienTrach, [...new Set(hosts)]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Lộc hoặc Hóa Khoa cư trực tiếp tại Điền Trạch (tách riêng với Lộc Tồn ở mục 7.22) và sạch Tuần/Triệt/Kình/Kỵ'),
        });
      }

      if (hasResident(dienTrach, 'Hóa Quyền')) {
        const qHost = [...dienTrach.majorStars, ...dienTrach.minorStars].find(
          (s) => s.name === 'Hóa Quyền' || s.sihuaTransform === 'Hóa Quyền',
        )?.name ?? 'Hóa Quyền';
        push({
          palace: 'Điền Trạch',
          star: 'Hóa Quyền',
          section: '7.24',
          reading: 'Nguồn ghi nhận xu hướng chủ động quyết định chuyện nhà cửa và chú trọng không gian sống có quy mô, khang trang. Đây là diễn ý tham khảo theo một hóa tinh.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.24 (L9581–9586): Hóa Quyền cư Điền Trạch. Đây là diễn ý.',
          placementVi: describePalacePlacement(dienTrach, [qHost]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Quyền cư trực tiếp tại Điền Trạch và sạch Tuần/Triệt/Kình/Kỵ'),
        });
      }

      const qqDt = hasResident(dienTrach, 'Ân Quang') ? 'Ân Quang' : hasResident(dienTrach, 'Thiên Quý') ? 'Thiên Quý' : null;
      if (qqDt) {
        push({
          palace: 'Điền Trạch',
          star: qqDt,
          section: '7.30',
          reading: 'Nguồn ghi nhận cơ sở thuận lợi để nhận sự hỗ trợ hoặc chia sẻ nguồn lực nhà cửa từ gia đình, người thân. Đây là diễn ý tham khảo theo một phụ tinh.',
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.30 (L9613–9616): ${qqDt} cư Điền Trạch. Đây là diễn ý.`,
          placementVi: describePalacePlacement(dienTrach, [qqDt]),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Ân Quang hoặc Thiên Quý cư trực tiếp tại Điền Trạch và sạch Tuần/Triệt/Kình/Kỵ'),
        });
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

  // II.19.1 Verified high-priority Phú cục patterns on Tài Bạch & Điền Trạch (19.1.3, 19.1.4, 19.1.5)
  if (taiBach) evaluateWealthPhanCuc(sheet.palacesByBranch, taiBach, push);
  if (dienTrach) evaluateWealthPhanCuc(sheet.palacesByBranch, dienTrach, push);

  // Wave 3 clean Tài–Điền rules (+16 sections, single source of truth with Server)
  const wave3Wealth = extractWave3TaiDienRules({
    palacesByBranch: sheet.palacesByBranch,
    taiBach,
    dienTrach,
    menh: sheet.palacesByBranch.find((p) => p.isMenh || p.palaceName === 'Mệnh'),
    than: sheet.palacesByBranch.find((p) => p.isThan),
  });
  for (const r of wave3Wealth.rules) push(toWebWealthReading(r));

  return out;
}
