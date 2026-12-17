import type { WebFullBundle } from '../types/viewModels';
import { STAR_EVERYDAY_SYMBOLISM } from './everydaySymbolism';

export type GlossaryCategoryId =
  | 'chinh-tinh'
  | 'phu-tinh'
  | 'cung'
  | 'tu-hoa'
  | 'do-sang'
  | 'khai-niem';

export type GlossaryFilterCategory = GlossaryCategoryId | 'all' | 'on-chart';

export interface GlossaryCategoryMeta {
  readonly id: GlossaryCategoryId;
  readonly labelVi: string;
  readonly shortLabelVi: string;
}

export interface GlossaryContextNote {
  readonly palace: 'Quan Lộc' | 'Phu Thê' | 'Tài Bạch';
  readonly condition: string;
  readonly meaning: string;
  readonly source: string;
}

export interface GlossaryEntry {
  readonly id: string;
  readonly term: string;
  readonly aliases?: readonly string[];
  readonly category: GlossaryCategoryId;
  readonly shortMeaningVi: string;
  readonly everydayExampleVi: string;
  readonly contextNotes?: readonly GlossaryContextNote[];
  /**
   * Phrases safe to auto-highlight inline inside prose.
   * Defaults to `[term, ...(aliases ?? [])]` when omitted.
   */
  readonly inlineTerms?: readonly string[];
}

export const GLOSSARY_CATEGORIES: readonly GlossaryCategoryMeta[] = [
  { id: 'cung', labelVi: '12 Cung & Thân', shortLabelVi: '12 Cung' },
  { id: 'chinh-tinh', labelVi: '14 Chính Tinh', shortLabelVi: 'Chính Tinh' },
  { id: 'phu-tinh', labelVi: 'Phụ Tinh & Sát Tinh', shortLabelVi: 'Phụ Tinh' },
  { id: 'tu-hoa', labelVi: 'Tứ Hóa', shortLabelVi: 'Tứ Hóa' },
  { id: 'do-sang', labelVi: 'Độ Sáng Sao', shortLabelVi: 'Độ Sáng' },
  { id: 'khai-niem', labelVi: 'Tuần/Triệt & Cách Cục', shortLabelVi: 'Khái Niệm' },
] as const;

const MAJOR_STAR_NAMES = new Set<string>([
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
]);

export function normalizeVietnamese(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function toSlug(term: string): string {
  return normalizeVietnamese(term).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function capitalizeVi(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const SINGLE_WORD_STAR_NAMES = new Set<string>([
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
]);

const STAR_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'Phúc Đức': ['Sao Phúc Đức'],
  'Bác Sỹ': ['Bác Sĩ'],
  'Lực Sĩ': ['Lực Sỹ'],
  'Thiên Hỷ': ['Thiên Hỉ'],
  'Hỷ Thần': ['Hỉ Thần'],
  'Tràng Sinh': ['Trường Sinh'],
};

// These are conditional, Nam Phái reference notes, not labels inferred from a name.
const CONTEXT_NOTES: Readonly<Partial<Record<string, readonly GlossaryContextNote[]>>> = {
  'Thiên Tướng': [
    { palace: 'Quan Lộc', condition: 'Đơn thủ, đắc tại Sửu/Mùi hoặc Tỵ/Hợi', meaning: 'Nguồn đọc Sửu/Mùi thuận về đường nghề, còn Tỵ/Hợi thiên về kỹ năng chuyên môn. Cùng chữ Đắc nhưng không cùng câu luận. Sát tinh là một nhóm sao, không phải tên riêng Thất Sát; gặp Kình đồng cung còn phải xét riêng.', source: 'Tân Biên, phần II mục 3.11, 8.11' },
    { palace: 'Phu Thê', condition: 'Đơn thủ tại Sửu/Mùi/Tỵ/Hợi; tách riêng trường hợp đồng cung Tử Vi', meaning: 'Khi đọc quan hệ, xét cách hai bên quyết việc chung và thời điểm cam kết. Trường hợp cùng Tử Vi có thêm nét cả hai đều giữ ý riêng; không dùng kết luận nghề nghiệp.', source: 'Tân Biên, phần II mục 14.11' },
  ],
  'Thất Sát': [
    { palace: 'Quan Lộc', condition: 'Đơn thủ Dần/Thân khác với đồng cung Vũ Khúc hoặc Liêm Trinh', meaning: 'Vị trí Dần/Thân nhấn vào cách xử lý việc khó. Tại Sửu/Mùi, nếu đồng cung Liêm Trinh thì đối chiếu riêng cơ hội nghề đi kèm thay đổi ở mục 8.2. Chỉ có Đắc không được lấy câu Dần/Thân.', source: 'Tân Biên, phần II mục 3.13, 8.2, 8.13' },
    { palace: 'Phu Thê', condition: 'Xét cung, vị trí và chính tinh đi cùng; không suy từ chữ Đắc', meaning: 'Tại Sửu/Mùi, đồng cung Liêm Trinh thì đọc theo khác biệt khi cam kết ở mục 14.2, không lấy lời Quan Lộc. Nếu không có tổ hợp đó, không mượn nhánh này. Gặp Kình Dương là điều kiện khác, không đồng nghĩa với Hóa Kỵ.', source: 'Tân Biên, phần II mục 3.13, 14.2, 14.13' },
  ],
  'Đẩu Quân': [
    { palace: 'Quan Lộc', condition: 'Tọa thủ và được nhiều sao hỗ trợ hội hợp; nguồn nhấn vào Tử Vi và Thiên Phủ', meaning: 'Có thể bổ trợ mặt công danh trong tổ hợp này. Đây là tác dụng có điều kiện, không đổi Đẩu Quân từ phụ tinh thành chính tinh và không gọi nó luôn là cát tinh.', source: 'Tân Biên, phần II mục 3.51' },
    { palace: 'Phu Thê', condition: 'Xét các sao hội hợp thuận hay bất lợi', meaning: 'Nguồn tách hai chiều theo sao hội hợp. Chỉ thấy Đẩu Quân thì chưa đủ để luận mức hòa hợp hay độ bền của quan hệ.', source: 'Tân Biên, phần II mục 14.32' },
  ],
};

const STAR_GLOSSARY_ENTRIES: readonly GlossaryEntry[] = (() => {
  const seenIds = new Set<string>();
  return Object.entries(STAR_EVERYDAY_SYMBOLISM).map(([starName, lex]) => {
    const isMajor = MAJOR_STAR_NAMES.has(starName);
    const baseMeaning = `${capitalizeVi(lex.everydayVi)}.`;
    const workExample = `Trong công việc thường thiên về ${lex.workHabitVi}.${
      lex.triggerVi ? ` Lưu ý: ${lex.triggerVi}.` : ''
    }`;
    const baseId = `${isMajor ? 'chinh-tinh' : 'phu-tinh'}-${toSlug(starName)}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    seenIds.add(id);
    const aliases = STAR_ALIASES[starName];
    const inlineTerms = SINGLE_WORD_STAR_NAMES.has(starName)
      ? [`Sao ${starName}`]
      : (() => {
          const base = [starName, ...(aliases ?? [])];
          const prefixed = base
            .filter((name) => {
              const firstWord = name.split(' ')[0];
              return (
                name.includes(' ') &&
                firstWord !== undefined &&
                SINGLE_WORD_STAR_NAMES.has(firstWord)
              );
            })
            .map((name) => `Sao ${name}`);
          return prefixed.length > 0 ? [...base, ...prefixed] : undefined;
        })();
    return {
      id,
      term: starName,
      ...(aliases ? { aliases } : {}),
      ...(inlineTerms ? { inlineTerms } : {}),
      category: isMajor ? 'chinh-tinh' : 'phu-tinh',
      shortMeaningVi: baseMeaning,
      everydayExampleVi: workExample,
      ...(CONTEXT_NOTES[starName] ? { contextNotes: CONTEXT_NOTES[starName] } : {}),
    };
  });
})();

const PALACE_GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'cung-menh',
    term: 'Mệnh',
    aliases: ['Cung Mệnh', 'Mệnh cung'],
    inlineTerms: ['Cung Mệnh', 'Mệnh cung'],
    category: 'cung',
    shortMeaningVi: 'Trung tâm lá số: tính cách cốt lõi, khí chất, cách bạn phản ứng với đời.',
    everydayExampleVi:
      'Ví dụ: người Mệnh có Thiên Cơ thường hay cân nhắc nhiều phương án trước khi chốt việc.',
  },
  {
    id: 'cung-than',
    term: 'Thân',
    aliases: ['Cung Thân', 'Thân cung'],
    inlineTerms: ['Cung Thân', 'Thân cung'],
    category: 'cung',
    shortMeaningVi: 'Cung Thân gợi ý lĩnh vực bạn thường thể hiện tính cách qua hành động.',
    everydayExampleVi:
      'Ví dụ: Thân cư Quan Lộc nghĩa là càng trưởng thành bạn càng dồn tâm sức cho sự nghiệp.',
  },
  {
    id: 'cung-phu-mau',
    term: 'Phụ Mẫu',
    aliases: ['Cung Phụ Mẫu'],
    category: 'cung',
    shortMeaningVi: 'Mối quan hệ với cha mẹ, nền tảng gia đình và cách tương tác với cấp trên.',
    everydayExampleVi:
      'Ví dụ: cung Phụ Mẫu sáng đẹp thường gặp sếp hoặc bậc tiền bối dễ tính, hay nâng đỡ.',
  },
  {
    id: 'cung-phuc-duc',
    term: 'Phúc Đức',
    aliases: ['Cung Phúc Đức'],
    category: 'cung',
    shortMeaningVi: 'Đời sống tinh thần, sự bình an bên trong, phúc phần dòng họ và gu hưởng thụ.',
    everydayExampleVi:
      'Ví dụ: cung Phúc Đức yên ổn giúp bạn giữ được tâm thế nhẹ nhàng ngay cả khi công việc bận rộn.',
  },
  {
    id: 'cung-dien-trach',
    term: 'Điền Trạch',
    aliases: ['Cung Điền Trạch'],
    category: 'cung',
    shortMeaningVi: 'Nhà cửa, đất đai, không gian sống, tài sản tích lũy và không khí trong gia đình.',
    everydayExampleVi:
      'Ví dụ: cung Điền Trạch vững thường dễ giữ tài sản cố định hoặc thích chăm chút tổ ấm.',
  },
  {
    id: 'cung-quan-loc',
    term: 'Quan Lộc',
    aliases: ['Cung Quan Lộc'],
    category: 'cung',
    shortMeaningVi: 'Công việc, nghề nghiệp, phong cách làm việc và đường thăng tiến.',
    everydayExampleVi:
      'Ví dụ: nhìn cung Quan Lộc để biết bạn hợp làm chuyên môn sâu, quản lý hay kinh doanh tự do.',
  },
  {
    id: 'cung-no-boc',
    term: 'Nô Bộc',
    aliases: ['Cung Nô Bộc', 'Giao Hữu', 'Cung Giao Hữu'],
    category: 'cung',
    shortMeaningVi: 'Bạn bè, đồng nghiệp, nhân viên, đối tác và mạng lưới quan hệ xã hội.',
    everydayExampleVi:
      'Ví dụ: cung Nô Bộc nhiều cát tinh cho thấy dễ gặp cộng sự đắc lực và bạn bè đáng tin.',
  },
  {
    id: 'cung-thien-di',
    term: 'Thiên Di',
    aliases: ['Cung Thiên Di'],
    category: 'cung',
    shortMeaningVi: 'Môi trường bên ngoài, việc đi xa, giao tiếp xã hội và ấn tượng người ngoài nhìn vào bạn.',
    everydayExampleVi:
      'Ví dụ: cung Thiên Di sáng mạnh thường càng ra ngoài mở rộng quan hệ hoặc đi xa càng có cơ hội.',
  },
  {
    id: 'cung-tat-ach',
    term: 'Tật Ách',
    aliases: ['Cung Tật Ách'],
    category: 'cung',
    shortMeaningVi: 'Sức khỏe thể chất, điểm yếu cơ thể cần phòng ngừa và áp lực tâm lý ẩn bên trong.',
    everydayExampleVi:
      'Ví dụ: xem cung Tật Ách để tham chiếu nếp sinh hoạt, nhịp nghỉ ngơi và cách điều tiết áp lực sống.',
  },
  {
    id: 'cung-tai-bach',
    term: 'Tài Bạch',
    aliases: ['Cung Tài Bạch'],
    category: 'cung',
    shortMeaningVi: 'Cách kiếm tiền, dòng tiền ra vào, thói quen chi tiêu và tư duy quản lý tài chính.',
    everydayExampleVi:
      'Ví dụ: cung Tài Bạch có Vũ Khúc thường tính toán rõ ràng, thích nguồn thu chắc chắn theo hiệu quả.',
  },
  {
    id: 'cung-tu-tuc',
    term: 'Tử Tức',
    aliases: ['Cung Tử Tức'],
    category: 'cung',
    shortMeaningVi: 'Con cái, cách nuôi dạy thế hệ sau, học trò hoặc các dự án do mình gây dựng.',
    everydayExampleVi:
      'Ví dụ: ngoài chuyện con cái, cung Tử Tức cũng phản ánh duyên làm việc với người trẻ và cấp dưới.',
  },
  {
    id: 'cung-phu-the',
    term: 'Phu Thê',
    aliases: ['Cung Phu Thê'],
    category: 'cung',
    shortMeaningVi: 'Tình duyên, hôn nhân, mẫu người bạn đời và cách hai người giao tiếp chung sống.',
    everydayExampleVi:
      'Ví dụ: xem cung Phu Thê để hiểu nhịp điệu tình cảm và điều cần nhường nhịn nhau trong nhà.',
  },
  {
    id: 'cung-huynh-de',
    term: 'Huynh Đệ',
    aliases: ['Cung Huynh Đệ'],
    category: 'cung',
    shortMeaningVi: 'Anh chị em ruột thịt, bạn thân ngang hàng và khả năng tích lũy tiền mặt dự phòng.',
    everydayExampleVi:
      'Ví dụ: cung Huynh Đệ hòa hợp giúp bạn dễ phối hợp với anh em hoặc đồng đội ngang cấp.',
  },
];

const TU_HOA_GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'tu-hoa-hoa-loc',
    term: 'Hóa Lộc',
    category: 'tu-hoa',
    shortMeaningVi: 'Biến hóa theo hướng thuận lợi, có duyên, dễ sinh tài lộc và cảm giác thoải mái.',
    everydayExampleVi:
      'Ví dụ: Hóa Lộc ở Tài Bạch hoặc Quan Lộc giúp công việc dễ có khách, dễ gặp cơ hội tăng thu nhập.',
  },
  {
    id: 'tu-hoa-hoa-quyen',
    term: 'Hóa Quyền',
    category: 'tu-hoa',
    shortMeaningVi: 'Tăng sức chủ động, ý chí quyết đoán, khả năng kiểm soát và nắm quyền điều phối.',
    everydayExampleVi:
      'Ví dụ: Hóa Quyền ở Quan Lộc giúp bạn dễ được giao trọng trách, nhưng cần tránh áp đặt quá cứng.',
  },
  {
    id: 'tu-hoa-hoa-khoa',
    term: 'Hóa Khoa',
    category: 'tu-hoa',
    shortMeaningVi: 'Danh tiếng tốt, học vấn, cách xử lý khéo léo có lý lẽ và khả năng hóa giải rắc rối.',
    everydayExampleVi:
      'Ví dụ: gặp việc khó nhưng có Hóa Khoa thì thường tìm được người hướng dẫn hoặc cách giải quyết êm đẹp.',
  },
  {
    id: 'tu-hoa-hoa-ky',
    term: 'Hóa Kỵ',
    category: 'tu-hoa',
    shortMeaningVi: 'Một trong bốn phép Hóa; ý nghĩa cần xét theo vị trí, tổ hợp và cách luận của từng nguồn.',
    everydayExampleVi:
      'Mỗi cung và tổ hợp có thể được luận khác nhau; không dùng tên gọi để kết luận toàn bộ lá số.',
  },
];

const BRIGHTNESS_GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'do-sang-mieu-dia',
    term: 'Miếu địa',
    aliases: ['Miếu'],
    inlineTerms: ['Miếu địa'],
    category: 'do-sang',
    shortMeaningVi: 'Độ sáng cao nhất của sao — phát huy trọn vẹn mặt tốt, vững vàng và rõ nét nhất.',
    everydayExampleVi:
      'Giống như người có chuyên môn giỏi được đặt đúng vị trí sở trường, làm ít mà hiệu quả cao.',
  },
  {
    id: 'do-sang-vuong-dia',
    term: 'Vượng địa',
    aliases: ['Vượng'],
    inlineTerms: ['Vượng địa'],
    category: 'do-sang',
    shortMeaningVi: 'Sao rất sáng và giàu năng lượng, chỉ sau Miếu địa — dễ tạo thành quả rõ rệt.',
    everydayExampleVi:
      'Ví dụ: chính tinh ở Vượng địa giúp bạn có đà phát triển mạnh khi gặp đúng môi trường.',
  },
  {
    id: 'do-sang-dac-dia',
    term: 'Đắc địa',
    aliases: ['Đắc'],
    inlineTerms: ['Đắc địa'],
    category: 'do-sang',
    shortMeaningVi: 'Sao ở vị trí thuận lợi, đủ lực phát huy ưu điểm nhưng vẫn cần nỗ lực duy trì.',
    everydayExampleVi:
      'Giống như có nền tảng tốt sẵn trong tay: càng rèn luyện đều đặn thì kết quả càng chắc.',
  },
  {
    id: 'do-sang-binh-hoa',
    term: 'Bình hòa',
    aliases: ['Bình'],
    inlineTerms: ['Bình hòa'],
    category: 'do-sang',
    shortMeaningVi: 'Độ sáng trung tính — không quá bùng nổ nhưng ổn định, chịu ảnh hưởng mạnh từ sao đi cùng.',
    everydayExampleVi:
      'Ví dụ: sao Bình hòa gặp thêm cát tinh hay Hóa Lộc thì vẫn bật lên rất tốt.',
  },
  {
    id: 'do-sang-ham-dia',
    term: 'Hãm địa',
    aliases: ['Hãm'],
    inlineTerms: ['Hãm địa'],
    category: 'do-sang',
    shortMeaningVi: 'Sao ở vị trí yếu thế, dễ bộc lộ mặt trái hoặc phải vất vả gấp đôi mới đạt kết quả.',
    everydayExampleVi:
      'Không có nghĩa là xấu hoàn toàn: biết điểm yếu ở Hãm địa giúp bạn chủ động bù đắp bằng kỷ luật và chọn môi trường phù hợp.',
  },
];

const CONCEPT_GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'khai-niem-tuan-trung',
    term: 'Tuần Trung',
    aliases: ['Tuần Không', 'Tuần Trung Không Vong'],
    category: 'khai-niem',
    shortMeaningVi: 'Vòng ngăn cách nhẹ mang tính bao bọc, làm chậm nhịp hoặc giảm bớt độ gắt của sao trong cung.',
    everydayExampleVi:
      'Ví dụ: cung có sát tinh gặp Tuần Trung thì bớt xung đột; ngược lại cung đẹp gặp Tuần thì thành quả đến chậm hơn nhưng bền.',
  },
  {
    id: 'khai-niem-triet-lo',
    term: 'Triệt Lộ',
    aliases: ['Triệt Không', 'Triệt Lộ Không Vong'],
    category: 'khai-niem',
    shortMeaningVi: 'Rào cản cắt ngang khá mạnh ở giai đoạn tiền vận (trước ~30 tuổi), sau đó giảm dần ảnh hưởng.',
    everydayExampleVi:
      'Ví dụ: Triệt đóng ở Quan Lộc thời trẻ thường hay đổi việc hoặc khởi đầu trắc trở, qua tuổi 30 mới thông suốt.',
  },
  {
    id: 'khai-niem-vo-chinh-dieu',
    term: 'Vô Chính Diệu',
    category: 'khai-niem',
    shortMeaningVi: 'Cung không có chính tinh tọa thủ — linh hoạt, dễ thích nghi và chịu ảnh hưởng mạnh từ cung đối diện (Xung Chiếu).',
    everydayExampleVi:
      'Người Mệnh Vô Chính Diệu giống như "nước trong bình": chọn đúng môi trường và người đồng hành tốt sẽ phát triển rất nhanh.',
  },
  {
    id: 'khai-niem-tam-hop',
    term: 'Tam Hợp',
    category: 'khai-niem',
    shortMeaningVi: 'Ba cung tạo thành tam giác hỗ trợ trực tiếp cho nhau (ví dụ Mệnh – Tài Bạch – Quan Lộc).',
    everydayExampleVi:
      'Khi xem sự nghiệp hay tiền bạc, không chỉ nhìn 1 cung mà luôn xem cả bộ Tam Hợp để thấy nguồn lực hỗ trợ.',
  },
  {
    id: 'khai-niem-xung-chieu',
    term: 'Xung Chiếu',
    aliases: ['Đối Cung'],
    category: 'khai-niem',
    shortMeaningVi: 'Cung nằm thẳng đối diện qua tâm lá số, tác động trực diện như tấm gương phản chiếu.',
    everydayExampleVi:
      'Ví dụ: Thiên Di xung chiếu về Mệnh cho thấy môi trường bên ngoài tác động trực tiếp đến cách bạn thể hiện.',
  },
  {
    id: 'khai-niem-dai-han',
    term: 'Đại Hạn',
    aliases: ['Đại Vận'],
    category: 'khai-niem',
    shortMeaningVi: 'Chu kỳ vận trình 10 năm liên tiếp, quyết định bức tranh lớn và chủ đề chính của cả một thập kỷ.',
    everydayExampleVi:
      'Ví dụ: bước sang Đại Hạn ở Quan Lộc sáng đẹp thì cả giai đoạn 10 năm đó dễ bứt phá nghề nghiệp.',
  },
  {
    id: 'khai-niem-luu-nien',
    term: 'Lưu Niên',
    category: 'khai-niem',
    shortMeaningVi: 'Vận hạn của từng năm dương/âm lịch cụ thể, phản ánh sự kiện nổi bật trong năm đang xem.',
    everydayExampleVi:
      'Đại Hạn giống như "mùa" (10 năm), còn Lưu Niên giống như "thời tiết" của riêng năm đó.',
  },
  {
    id: 'khai-niem-menh-khac-cuc',
    term: 'Mệnh khắc Cục',
    category: 'khai-niem',
    shortMeaningVi: 'Ngũ hành bản mệnh chế ngự môi trường (Cục): bạn có xu hướng tự chủ, hay tự mở lối thay vì chiều theo hoàn cảnh.',
    everydayExampleVi:
      'Thời đầu có thể thấy môi trường hơi nghịch ý và phải tự xoay xở nhiều, nhưng càng rèn bản lĩnh càng dễ làm chủ cuộc chơi.',
  },
  {
    id: 'khai-niem-cuc-khac-menh',
    term: 'Cục khắc Mệnh',
    category: 'khai-niem',
    shortMeaningVi: 'Môi trường (Cục) tạo áp lực lên bản mệnh: hoàn cảnh dễ đòi hỏi cao hoặc thử thách nhiều hơn.',
    everydayExampleVi:
      'Nên chọn môi trường có quy trình rõ ràng, tránh ôm đồm quá sức và rèn kỹ năng thích nghi để biến áp lực thành đòn bẩy.',
  },
  {
    id: 'khai-niem-sat-pha-lang',
    term: 'Sát Phá Lang',
    category: 'khai-niem',
    shortMeaningVi: 'Bộ ba Thất Sát – Phá Quân – Tham Lang luôn đi cùng nhau trong Tam Hợp, chủ về hành động, đột phá và thay đổi.',
    everydayExampleVi:
      'Người mang cách Sát Phá Lang thường không chịu ngồi yên: hợp kinh doanh, khởi nghiệp, dự án mới hoặc việc cần quyết đoán nhanh.',
  },
  {
    id: 'khai-niem-co-nguyet-dong-luong',
    term: 'Cơ Nguyệt Đồng Lương',
    category: 'khai-niem',
    shortMeaningVi: 'Bộ tứ Thiên Cơ – Thái Âm – Thiên Đồng – Thiên Lương hội chiếu, chủ về mưu lược, chuyên môn và sự bền bỉ.',
    everydayExampleVi:
      'Thường hợp làm cố vấn, kỹ thuật, tài chính, giáo dục hoặc xây dựng sự nghiệp vững chắc trong tổ chức lớn.',
  },
  {
    id: 'khai-niem-tu-phu-vu-tuong',
    term: 'Tử Phủ Vũ Tướng',
    category: 'khai-niem',
    shortMeaningVi: 'Bộ Tử Vi – Thiên Phủ – Vũ Khúc – Thiên Tướng hội hợp, chủ về lãnh đạo, quản trị và giữ chuẩn mực.',
    everydayExampleVi:
      'Hợp vai trò quản lý, điều hành, tài chính hoặc những lĩnh vực đòi hỏi uy tín, kỷ luật và tầm nhìn hệ thống.',
  },
  {
    id: 'khai-niem-phu-tuong-trieu-vien',
    term: 'Phủ Tướng Triều Viên',
    category: 'khai-niem',
    shortMeaningVi: 'Cách cục Thiên Phủ và Thiên Tướng cùng chiếu về hỗ trợ cung Mệnh, chủ về nền tảng vững, hậu thuẫn tốt và đời sống ổn định.',
    everydayExampleVi:
      'Thường gặp quý nhân hoặc hệ thống hỗ trợ tốt; càng giữ chữ tín và làm việc bài bản thì tài lộc càng bền.',
  },
];

export const HAN_VIET_GLOSSARY: readonly GlossaryEntry[] = [
  ...PALACE_GLOSSARY_ENTRIES,
  ...STAR_GLOSSARY_ENTRIES,
  ...TU_HOA_GLOSSARY_ENTRIES,
  ...BRIGHTNESS_GLOSSARY_ENTRIES,
  ...CONCEPT_GLOSSARY_ENTRIES,
];

function normalizeExactKey(input: string): string {
  return input.trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
}

const EXACT_LOOKUP_INDEX: ReadonlyMap<string, GlossaryEntry> = (() => {
  const map = new Map<string, GlossaryEntry>();
  for (const entry of HAN_VIET_GLOSSARY) {
    map.set(normalizeExactKey(entry.term), entry);
    if (entry.aliases) {
      for (const alias of entry.aliases) {
        const key = normalizeExactKey(alias);
        if (!map.has(key)) {
          map.set(key, entry);
        }
      }
    }
  }
  return map;
})();

const LOOKUP_INDEX: ReadonlyMap<string, GlossaryEntry> = (() => {
  const map = new Map<string, GlossaryEntry>();
  for (const entry of HAN_VIET_GLOSSARY) {
    map.set(normalizeVietnamese(entry.term), entry);
    if (entry.aliases) {
      for (const alias of entry.aliases) {
        const key = normalizeVietnamese(alias);
        if (!map.has(key)) {
          map.set(key, entry);
        }
      }
    }
  }
  return map;
})();

const BRIGHTNESS_CODE_TO_TERM: Readonly<Record<string, string>> = {
  m: 'Miếu địa',
  mieu: 'Miếu địa',
  'mieu dia': 'Miếu địa',
  v: 'Vượng địa',
  vuong: 'Vượng địa',
  'vuong dia': 'Vượng địa',
  d: 'Đắc địa',
  dac: 'Đắc địa',
  'dac dia': 'Đắc địa',
  b: 'Bình hòa',
  binh: 'Bình hòa',
  'binh hoa': 'Bình hòa',
  h: 'Hãm địa',
  ham: 'Hãm địa',
  'ham dia': 'Hãm địa',
};

export function parseGlossaryStarQuery(raw: string) {
  const text = normalizeVietnamese(raw);
  const result = /^(.*?)\s*(?:\(([^()]+)\)|\s+(mieu|vuong|dac|binh|ham)(?: dia| hoa)?)$/.exec(text);
  if (!result) return undefined;
  const entry = LOOKUP_INDEX.get(result[1]!.trim());
  const brightnessTerm = BRIGHTNESS_CODE_TO_TERM[result[2]?.trim() ?? result[3] ?? ''];
  if (!entry || !brightnessTerm || (entry.category !== 'chinh-tinh' && entry.category !== 'phu-tinh')) return undefined;
  return { entry, brightnessTerm };
}

export function extractGlossaryStarPlacements(bundle: WebFullBundle | null | undefined, term: string, grade?: string) {
  const sheet = bundle?.activeSheet;
  if (!sheet || sheet.isInvariantMasked || bundle?.effectiveShichenBranch === null || bundle?.expertReport?.mode === 'INVARIANT_ONLY') return [];
  return sheet.palacesByBranch.flatMap(palace => {
    const resident = [...palace.majorStars, ...palace.minorStars];
    const direct = resident.find(star => star.name === term);
    const star = direct ?? palace.borrowedMajorStars.find(candidate => candidate.name === term);
    if (!star) return [];
    const brightness = star.brightness
      ? BRIGHTNESS_CODE_TO_TERM[normalizeVietnamese(star.brightness)] ?? star.brightness : undefined;
    if (grade && brightness !== grade) return [];
    const coPresent = direct
      ? resident.filter(other => other.name !== term && (other.isMajor ||
          ['Kình Dương', 'Đà La', 'Đẩu Quân'].includes(other.name)))
        .map(other => other.name).sort((a, b) => a.localeCompare(b, 'vi'))
      : [];
    return [{ palace: palace.palaceName, branch: palace.branchVi, brightness, borrowed: !direct, coPresent,
      transform: star.sihuaTransform }];
  }).sort((a, b) => a.palace.localeCompare(b.palace, 'vi') || a.branch.localeCompare(b.branch, 'vi'));
}

/** Only direct placements supported by the reviewed palace passages. */
export function hoaKyPalaceNotes(bundle: WebFullBundle | null | undefined): GlossaryContextNote[] {
  const sheet = bundle?.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle?.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') return [];
  return sheet.palacesByBranch.flatMap<GlossaryContextNote>(p => {
    const residents = [...p.majorStars, ...p.minorStars];
    const hasKy = residents.some(s => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (!hasKy) return [];
    if (p.palaceName === 'Quan Lộc' && [1, 7].includes(p.branchIndex) &&
        p.majorStars.some(s => s.name === 'Thái Dương') && p.majorStars.some(s => s.name === 'Thái Âm')) {
      return [{ palace: 'Quan Lộc' as const, condition: `Hóa Kỵ tại ${p.branchVi}, cùng cung Thái Dương và Thái Âm`,
        meaning: 'Nguồn nêu một cách đọc thuận về đường nghề trong tổ hợp này. Đây chỉ là một điều kiện để tham khảo, không bảo đảm kết quả công việc.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.19; đối chiếu mục 3.26.' }];
    }
    if (p.palaceName === 'Phu Thê') {
      return [{ palace: 'Phu Thê' as const, condition: `Hóa Kỵ tại cung ${p.branchVi}`,
        meaning: 'Nguồn lưu ý khả năng bất đồng trong quan hệ vợ chồng. Một yếu tố riêng không quyết định chất lượng hay kết cục của mối quan hệ.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.22.' }];
    }
    return [];
  });
}

/** Source-bounded observations, never using projected stars as occupants. */
export function focusPalaceNotes(bundle: WebFullBundle | null | undefined, term: string): GlossaryContextNote[] {
  const sheet = bundle?.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle?.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') return [];
  return sheet.palacesByBranch.flatMap<GlossaryContextNote>(p => {
    const directAndClear = !p.tuanTrung && !p.trietLo &&
      ![...p.majorStars, ...p.minorStars].some(s =>
        s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (term === 'Thiên Đồng' && p.palaceName === 'Quan Lộc' && directAndClear &&
        !p.voChinhDieu && p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['Tỵ', 'Hợi'].includes(p.branchVi)) {
      return [{ palace: 'Quan Lộc', condition: `Thiên Đồng đơn thủ tại ${p.branchVi}`,
        meaning: 'Nguồn xét công việc có tính di chuyển. Đây là một góc nhìn, không ấn định nghề hay dự báo công việc của bạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.3.' }];
    }
    if (term === 'Thiên Đồng' && p.palaceName === 'Phu Thê' && directAndClear &&
        !p.voChinhDieu && p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        p.branchVi === 'Mão') {
      return [{ palace: 'Phu Thê', condition: `Thiên Đồng đơn thủ tại ${p.branchVi}`,
        meaning: 'Nguồn gắn vị trí này với việc chậm kết hôn thì dễ thuận hơn. Đây là một cách đọc, không dự báo thời điểm hay kết cục, và không dùng câu phân vai giới tính.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.3.' }];
    }
    if (term === 'Thiên Lương' && p.palaceName === 'Quan Lộc' && directAndClear &&
        !p.voChinhDieu && p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['Sửu', 'Mùi'].includes(p.branchVi)) {
      return [{ palace: 'Quan Lộc', condition: `Thiên Lương đơn thủ tại ${p.branchVi}`,
        meaning: 'Nguồn xếp vị trí này ở mức bình thường và gợi hướng chuyên về y dược, sư phạm hoặc buôn bán. Đây là hướng tham khảo, không phải dự báo nghề của bạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.12.' }];
    }
    if (term === 'Thái Âm' && p.palaceName === 'Phu Thê' && directAndClear &&
        !p.voChinhDieu && p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['Dậu', 'Tuất', 'Hợi'].includes(p.branchVi)) {
      return [{ palace: 'Phu Thê', condition: `Thái Âm đơn thủ tại ${p.branchVi}`,
        meaning: 'Nguồn gắn vị trí này với sự hòa thuận lâu dài và có câu nhắc lập gia đình sớm. Đây là một cách đọc, không dự báo thời điểm kết hôn hay thuộc tính người phối ngẫu.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.8.' }];
    }
    if (term === 'Thất Sát' && p.palaceName === 'Quan Lộc' && directAndClear &&
        !p.voChinhDieu && p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['Dần', 'Thân'].includes(p.branchVi) &&
        [...p.majorStars, ...p.minorStars].some(s => s.sihuaTransform === 'Hóa Quyền' || s.name === 'Hóa Quyền')) {
      return [{ palace: 'Quan Lộc', condition: `Thất Sát tọa thủ tại ${p.branchVi} gặp Hóa Quyền đồng cung`,
        meaning: 'Nguồn nói về uy quyền và sự nể trọng khi Thất Sát tại Dần/Thân gặp Hóa Quyền cùng cung. Đây là một cách đọc có điều kiện, không bảo đảm chức vụ hay quyền hạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.29.' }];
    }
    if (term === 'Thất Sát' && p.palaceName === 'Phu Thê' && directAndClear &&
        !p.voChinhDieu && p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['Dần', 'Thân'].includes(p.branchVi)) {
      return [{ palace: 'Phu Thê', condition: `Thất Sát đơn thủ tại ${p.branchVi}`,
        meaning: 'Nguồn bàn đến việc kết hôn muộn và tính cương cường của hai người. Đây không phải kết luận về thời điểm hay tính cách của bạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13.' }];
    }
    if ((term === 'Ân Quang' || term === 'Thiên Quý') && p.palaceName === 'Phu Thê' && directAndClear &&
        p.minorStars.some(s => s.name === 'Ân Quang') && p.minorStars.some(s => s.name === 'Thiên Quý')) {
      return [{ palace: 'Phu Thê', condition: `Ân Quang và Thiên Quý cùng tọa tại ${p.branchVi}`,
        meaning: 'Nguồn liên hệ tình nghĩa với việc kết đôi. Đây là một cách đọc, không xác định câu chuyện của hai người.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.28.' }];
    }
    if ((term === 'Cô Thần' || term === 'Quả Tú') && p.palaceName === 'Phu Thê' && directAndClear &&
        p.minorStars.some(s => s.name === 'Cô Thần') && p.minorStars.some(s => s.name === 'Quả Tú')) {
      return [{ palace: 'Phu Thê', condition: `Cô Thần và Quả Tú cùng tọa tại ${p.branchVi}`,
        meaning: 'Nguồn liên hệ Cô Thần và Quả Tú cùng cung Phu Thê với bất hòa hoặc xa cách. Đây là một cách đọc, không dự báo chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.30.' }];
    }
    if (['Lộc Tồn', 'Bạch Hổ', 'Tấu Thư', 'Phục Binh', 'Thái Tuế'].includes(term) &&
        (p.palaceName === 'Quan Lộc' || p.palaceName === 'Phu Thê')) {
      const resident = p.minorStars;
      const present = (name: string) => resident.some(s => s.name === name);
      if (p.tuanTrung || p.trietLo || [...p.majorStars, ...resident].some(s =>
        s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) return [];
      const career = p.palaceName === 'Quan Lộc';
      if (term === 'Lộc Tồn' && present(term)) return [{ palace: p.palaceName,
        condition: `Lộc Tồn tọa thủ tại ${p.branchVi}`,
        meaning: career
          ? 'Nguồn đề cập năng lực tổ chức trong đường nghề. Một yếu tố riêng không bảo đảm chức vụ hay tài chính.'
          : 'Nguồn nhắc cân nhắc thời điểm kết hôn khi xem sự hòa hợp. Điều này không quy định tuổi kết hôn hay bảo đảm quan hệ.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${career ? '8.18' : '14.23'}.` }];
      if (!career && term === 'Phục Binh' && present(term)) return [{ palace: 'Phu Thê',
        condition: `Phục Binh tọa thủ tại ${p.branchVi}`,
        meaning: 'Nguồn xét việc hai người đã quen biết và qua lại trước khi kết hôn. Đây không phải khẳng định về câu chuyện của bạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.26.' }];
      if (!career && term === 'Thái Tuế' && present(term)) return [{ palace: 'Phu Thê',
        condition: `Thái Tuế tọa thủ tại ${p.branchVi}`,
        meaning: 'Nguồn lưu ý Thái Tuế tại Phu Thê có thể đi cùng xích mích trong gia đình. Một sao riêng không quyết định chất lượng hay kết cục quan hệ.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.25.' }];
      if (career && (term === 'Bạch Hổ' || term === 'Tấu Thư') && present('Bạch Hổ') && present('Tấu Thư')) {
        return [{ palace: 'Quan Lộc', condition: `Bạch Hổ và Tấu Thư cùng tọa tại ${p.branchVi}`,
          meaning: 'Nguồn nhấn vào khả năng văn chương và việc học ngoại ngữ. Đây là một cách đọc để đối chiếu, không bảo đảm năng lực.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.39.' }];
      }
      return [];
    }
    if ((term === 'Văn Xương' || term === 'Văn Khúc' || term === 'Thiên Mã') &&
        (p.palaceName === 'Quan Lộc' || p.palaceName === 'Phu Thê')) {
      const resident = p.minorStars;
      const blocked = p.tuanTrung || p.trietLo || [...p.majorStars, ...resident].some(s =>
        s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
      if (blocked) return [];
      const pair = resident.some(s => s.name === 'Văn Xương') && resident.some(s => s.name === 'Văn Khúc');
      const career = p.palaceName === 'Quan Lộc';
      if (term !== 'Thiên Mã' && pair) return [{ palace: p.palaceName,
        condition: `Văn Xương và Văn Khúc cùng tọa tại ${p.branchVi}`,
        meaning: career
          ? 'Nguồn nhấn mạnh năng lực văn chương trong đường nghề. Đây là một cách đọc, không bảo đảm kết quả công việc.'
          : 'Nguồn đề cập học thức của người bạn đời và sự hòa hợp khi sống chung. Đây không phải bảo đảm về một mối quan hệ.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${career ? '8.15' : '14.16'}.` }];
      if (term === 'Thiên Mã' && resident.some(s => s.name === term)) return [{ palace: p.palaceName,
        condition: `Thiên Mã tọa thủ tại ${p.branchVi}`,
        meaning: career
          ? 'Nguồn liên hệ đường nghề với công việc có tính di chuyển. Đây không phải một lựa chọn nghề nghiệp được định sẵn.'
          : 'Nguồn liên hệ sự gặp gỡ của vợ chồng với nơi xa. Điều này không xác định nơi hay thời điểm gặp gỡ.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${career ? '8.22' : '14.24'}.` }];
      return [];
    }
    if (term === 'Đẩu Quân' && p.palaceName === 'Tài Bạch' && p.minorStars.some(s => s.name === term)) {
      return [{ palace: 'Tài Bạch', condition: `Đẩu Quân tọa thủ tại ${p.branchVi}`,
        meaning: 'Cách đọc này chú ý đến việc gìn giữ tiền của. Một sao riêng không bảo đảm kết quả tài chính.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.29.' }];
    }
    if (term === 'Thiên Tướng' && p.palaceName === 'Quan Lộc' && !p.voChinhDieu && !p.tuanTrung && !p.trietLo &&
        p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['D', 'Đắc', 'Đắc địa'].includes(p.majorStars[0].brightness ?? '') &&
        [1, 5, 7, 11].includes(p.branchIndex) && !p.majorStars[0].sihuaTransform &&
        !p.minorStars.some(s => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) {
      const suuMui = p.branchIndex === 1 || p.branchIndex === 7;
      return [{
        palace: 'Quan Lộc',
        condition: `Thiên Tướng đơn thủ tại ${p.branchVi}, độ Đắc`,
        meaning: suuMui
          ? 'Cách đọc này nhấn vào khả năng đảm nhiệm nhiều mặt công việc và đường tiến thân có thể bớt trở ngại. Nó không bảo đảm chức vụ hay thăng tiến.'
          : 'Cách đọc này đặt trọng tâm vào công việc cần tay nghề kỹ thuật hoặc mỹ thuật, không xem mức độ nổi bật là thước đo duy nhất. Đó không phải một lời chọn nghề thay bạn.',
        source: `Tử Vi Đẩu Số Tân Biên, phần II, mục 8.11: Thiên Tướng đơn thủ tại ${suuMui ? 'Sửu/Mùi' : 'Tỵ/Hợi'}. Độ Đắc đối chiếu phần II, mục 3.11. Đây là diễn ý, không phải lời sách.`,
      }];
    }
    if (term === 'Thất Sát' && p.palaceName === 'Quan Lộc' && !p.voChinhDieu && !p.tuanTrung && !p.trietLo &&
        p.majorStars.length === 1 && p.majorStars[0]?.name === term &&
        ['M', 'Miếu', 'Miếu địa'].includes(p.majorStars[0].brightness ?? '') &&
        [0, 2, 6, 8].includes(p.branchIndex) && !p.majorStars[0].sihuaTransform &&
        !p.minorStars.some(s => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) {
      const danThan = p.branchIndex === 2 || p.branchIndex === 8;
      return [{ palace: 'Quan Lộc', condition: `Thất Sát đơn thủ tại ${p.branchVi}, độ Miếu`,
        meaning: danThan
          ? 'Nguồn đặt trọng tâm vào việc giải quyết công việc khó và vượt trở ngại. Đây không phải bảo đảm thành công.'
          : 'Nguồn cũng xét đường nghề nhưng nhắc đến những trở ngại đi kèm. Đây không phải dự báo chắc chắn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 3.13 và 8.13.' }];
    }
    return [];
  });
}

export function lookupGlossaryTerm(term: string): GlossaryEntry | undefined {
  if (!term) return undefined;
  const exact = EXACT_LOOKUP_INDEX.get(normalizeExactKey(term));
  if (exact) return exact;
  const key = normalizeVietnamese(term);
  const direct = LOOKUP_INDEX.get(key);
  if (direct) return direct;
  const decorated = parseGlossaryStarQuery(term);
  if (decorated) return decorated.entry;
  const mappedBrightness = BRIGHTNESS_CODE_TO_TERM[key];
  if (mappedBrightness) {
    return LOOKUP_INDEX.get(normalizeVietnamese(mappedBrightness));
  }
  return undefined;
}

export function searchGlossaryEntries(
  query: string,
  category: GlossaryFilterCategory = 'all',
  chartTerms?: ReadonlySet<string>,
): GlossaryEntry[] {
  const normalizedChartKeys = chartTerms
    ? new Set(Array.from(chartTerms, (t) => normalizeVietnamese(t)))
    : null;

  let filtered = HAN_VIET_GLOSSARY.filter((entry) => {
    if (category === 'on-chart') {
      if (!normalizedChartKeys || normalizedChartKeys.size === 0) return false;
      if (normalizedChartKeys.has(normalizeVietnamese(entry.term))) return true;
      return Boolean(
        entry.aliases?.some((a) => normalizedChartKeys.has(normalizeVietnamese(a))),
      );
    }
    if (category !== 'all') {
      return entry.category === category;
    }
    return true;
  });

  const decorated = parseGlossaryStarQuery(query);
  if (decorated) return filtered.filter(entry => entry.id === decorated.entry.id);
  const q = normalizeVietnamese(query);
  if (!q) {
    return [...filtered];
  }

  const scored: Array<{ entry: GlossaryEntry; score: number }> = [];
  for (const entry of filtered) {
    const normTerm = normalizeVietnamese(entry.term);
    const normAliases = (entry.aliases ?? []).map(normalizeVietnamese);
    const normShort = normalizeVietnamese(entry.shortMeaningVi);
    const normExample = normalizeVietnamese(entry.everydayExampleVi);

    let score = 0;
    if (normTerm === q || normAliases.some((a) => a === q)) {
      score = 100;
    } else if (normTerm.startsWith(q) || normAliases.some((a) => a.startsWith(q))) {
      score = 80;
    } else if (normTerm.includes(q) || normAliases.some((a) => a.includes(q))) {
      score = 60;
    } else if (normShort.includes(q)) {
      score = 35;
    } else if (normExample.includes(q)) {
      score = 20;
    }

    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.entry);
}

const ARCHETYPE_CONCEPTS = [
  'Sát Phá Lang',
  'Cơ Nguyệt Đồng Lương',
  'Tử Phủ Vũ Tướng',
  'Phủ Tướng Triều Viên',
  'Mệnh khắc Cục',
  'Cục khắc Mệnh',
] as const;

export function extractChartGlossaryTerms(bundle: WebFullBundle): Set<string> {
  const found = new Set<string>();
  const addIfKnown = (raw: string | null | undefined) => {
    if (!raw) return;
    const entry = lookupGlossaryTerm(raw);
    if (entry) found.add(entry.term);
  };

  const sheet = bundle.activeSheet;
  if (!sheet) return found;

  for (const palace of sheet.palacesByBranch ?? []) {
    addIfKnown(palace.palaceName);
    if (palace.isMenh) addIfKnown('Mệnh');
    if (palace.isThan) addIfKnown('Thân');
    if (palace.tuanTrung) addIfKnown('Tuần Trung');
    if (palace.trietLo) addIfKnown('Triệt Lộ');
    if (palace.voChinhDieu) {
      addIfKnown('Vô Chính Diệu');
      addIfKnown('Xung Chiếu');
    }
    if (palace.incomingPhiTinh?.some((p) => p.relation === 'XUNG_CHIEU')) {
      addIfKnown('Xung Chiếu');
    }

    const stars = [
      ...(palace.majorStars ?? []),
      ...(palace.borrowedMajorStars ?? []),
      ...(palace.minorStars ?? []),
    ];
    for (const star of stars) {
      addIfKnown(star.name);
      addIfKnown(star.sihuaTransform);
      addIfKnown(star.brightness);
    }
  }

  if (sheet.daiHanCycles?.length || sheet.daiHanSihua) {
    addIfKnown('Đại Hạn');
    addIfKnown('Tam Hợp');
  }
  if (sheet.luuNienSihua?.length || sheet.luuNienSummary) {
    addIfKnown('Lưu Niên');
    for (const ln of sheet.luuNienSihua ?? []) {
      addIfKnown(ln.transform);
      addIfKnown(ln.starName);
    }
  }

  const textSources = [
    sheet.menhCucRelationVi ?? '',
    ...(sheet.structuredPatterns ?? []).map((p) => p.nameVi),
    bundle.expertReport?.headline?.archetypeTitleVi ?? '',
    bundle.expertReport?.headline?.cucMenhPlainVi ?? '',
  ]
    .map(normalizeVietnamese)
    .join(' | ');

  for (const concept of ARCHETYPE_CONCEPTS) {
    if (textSources.includes(normalizeVietnamese(concept))) {
      addIfKnown(concept);
    }
  }

  return found;
}
