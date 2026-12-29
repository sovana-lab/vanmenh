import type { TienSinhMood } from './tienSinhBus';

export const TIEN_SINH_LANDING_SCRIPTS = {
  greeting: 'Chào bạn hữu duyên đến với Tĩnh Thất Vận Mệnh. Nhập ngày sinh hoặc quét ảnh lá số để khởi xem.',
  heroBubble: 'Biết mình để thuận thời, không vội vàng trước sóng gió.',
  returnVisitor: 'Lá số của bạn vẫn chờ sẵn. Bấm tiếp tục hoặc soi thêm một góc nhìn mới.',
} as const;

export const TIEN_SINH_INTRO_SCRIPTS = {
  opening: 'Khai mở Tĩnh Thất — Biết mệnh để tu tâm.',
  subtitle: 'Lá số là tấm bản đồ khí hậu, còn tay lái luôn ở nơi bạn.',
  soundHint: 'Bật nhạc cổ cầm nhẹ để giữ nhịp an tĩnh.',
} as const;

export const TIEN_SINH_SCAN_SCRIPTS = {
  idle: 'Đặt ảnh lá số rõ nét, đủ sáng. Tiên Sinh sẽ đọc giúp dữ liệu gốc rồi mời bạn kiểm tra lại.',
  thinking: 'Đang soi từng nét chữ và đối chiếu Can Chi giờ sinh...',
  successHigh: 'Đọc rõ ngày giờ sinh rồi! Bạn xem lại một lượt rồi bấm An sao chuẩn xác nhé.',
  successMedium: 'Đã trích xuất phần lớn thông tin. Bạn nhớ soát kỹ ngày âm/dương và giờ sinh trước khi an sao.',
  successLow: 'Ảnh hơi mờ hoặc thiếu góc. Mình điền tạm những gì thấy được, bạn chỉnh giúp phần còn trống nhé.',
  partial: 'Ngày sinh đã được che nên Tiên Sinh chỉ nhận diện cung vị và chính tinh. Bạn có thể nhập bổ sung để an sao chuẩn.',
  unrecognized: 'Chưa nhận ra bố cục lá số trong ảnh này. Thử ảnh chụp thẳng màn hình hoặc nhập tay trực tiếp nhé.',
  error: 'Đường truyền tạm chững một nhịp. Bạn thử quét lại hoặc nhập ngày giờ sinh thủ công để khỏi chờ lâu.',
} as const;

const PALACE_NAME_HINTS: Record<string, string> = {
  'mệnh': 'Cung Mệnh phản chiếu khí chất, thế mạnh tự nhiên và cách bạn đối diện biến động.',
  'phụ mẫu': 'Cung Phụ Mẫu soi duyên nâng đỡ từ cha mẹ, người đi trước và môi trường học hỏi.',
  'phúc đức': 'Cung Phúc Đức là gốc rễ tinh thần, sự an yên bên trong và cách bạn tìm lại cân bằng.',
  'điền trạch': 'Cung Điền Trạch nói về nơi ở, tài sản tích lũy và cảm giác vững vàng trong mái nhà.',
  'quan lộc': 'Cung Quan Lộc gợi mở hướng công việc phù hợp và nhịp phát triển bền lâu.',
  'nô bộc': 'Cung Nô Bộc soi mối duyên cộng sự, bạn bè và cách phối hợp để việc trôi chảy.',
  'thiên di': 'Cung Thiên Di cho thấy hình ảnh bạn khi bước ra ngoài và cơ hội nơi phương xa.',
  'tật ách': 'Cung Tật Ách nhắc nhịp nghỉ ngơi, cách chăm thân tâm và giữ năng lượng đều đặn.',
  'tài bạch': 'Cung Tài Bạch chỉ cách bạn tạo ra, giữ gìn và xoay vòng dòng tiền thực tế.',
  'tử tức': 'Cung Tử Tức soi duyên con cái, thế hệ nối tiếp và những dự án bạn dốc tâm nuôi dưỡng.',
  'phu thê': 'Cung Phu Thê phản chiếu cách bạn đồng hành, lắng nghe và giữ nhịp hòa hợp trong tình cảm.',
  'huynh đệ': 'Cung Huynh Đệ nói về anh chị em, đồng nghiệp thân cận và sức mạnh của sự sẻ chia.',
};

const BRANCH_HINTS: readonly string[] = [
  'Vị trí Tý (Thủy vượng): hợp lắng nghe, lên kế hoạch kín kẽ và giữ sức đường dài.',
  'Vị trí Sửu (Thổ tĩnh): hợp tích lũy bền bỉ, sắp xếp nền tảng trước khi bứt tốc.',
  'Vị trí Dần (Mộc khởi): giàu sức mở lối, thuận bắt đầu việc mới khi đã đủ chuẩn bị.',
  'Vị trí Mão (Mộc vượng): hợp kết nối khéo léo, mở rộng học hỏi và tinh chỉnh chi tiết.',
  'Vị trí Thìn (Thổ kho): nơi tụ khí ổn định, dễ giữ thành quả nếu kỷ luật rõ ràng.',
  'Vị trí Tỵ (Hỏa linh): nhạy bén quan sát, hợp phân tích chiến lược trước khi ra quyết định.',
  'Vị trí Ngọ (Hỏa thịnh): năng lượng nổi bật, dễ tạo dấu ấn nhưng cần giữ cái đầu mát.',
  'Vị trí Mùi (Thổ ôn): thuận dung hòa các mối quan hệ, giải quyết êm những nút thắt cũ.',
  'Vị trí Thân (Kim sắc): hợp rà soát hiệu quả, tối ưu quy trình và dứt khoát việc cần làm.',
  'Vị trí Dậu (Kim tinh): coi trọng chất lượng, dễ tiến xa khi đi sâu vào chuyên môn lõi.',
  'Vị trí Tuất (Thổ thủ): đề cao chữ tín và nguyên tắc, vững vàng trước lời bàn ra tán vào.',
  'Vị trí Hợi (Thủy sâu): giàu trực giác, thuận nghỉ dưỡng, chiêm nghiệm và đọc lại chặng đường.',
];

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/^cung\s+/, '');
}

export function getPalaceCompanionHint(
  palaceName?: string | null,
  branchIndex?: number,
): string {
  if (palaceName) {
    const normalized = normalizeKey(palaceName);
    const exact = PALACE_NAME_HINTS[normalized];
    if (exact) return exact;
    for (const [key, hint] of Object.entries(PALACE_NAME_HINTS)) {
      if (normalized.includes(key)) return hint;
    }
  }
  if (typeof branchIndex === 'number' && Number.isFinite(branchIndex)) {
    const idx = ((Math.floor(branchIndex) % 12) + 12) % 12;
    return BRANCH_HINTS[idx] ?? BRANCH_HINTS[0];
  }
  return 'Bấm vào từng cung để xem tam phương tứ chính và ý nghĩa đời thường.';
}

export const TIEN_SINH_LIFE_CARD_SCRIPTS = {
  auspicious: [
    'Mạch này đang thuận gió — tận dụng đà để làm chắc nền tảng, đừng vội chủ quan.',
    'Một tín hiệu sáng đáng ghi nhận. Giữ nhịp đều và chia sẻ đúng người sẽ bền hơn.',
    'Cơ hội thường đi cùng sự chuẩn bị sẵn. Bạn có thể tiến thêm một bước vững chắc.',
  ],
  caution: [
    'Đoạn này nên đi chậm một nhịp: kiểm tra kỹ điều kiện rồi mới cam kết.',
    'Thấy chỗ cần lưu ý sớm là điều hay — biết trước giúp bạn chủ động giữ biên an toàn.',
    'Không phải tin xấu, chỉ là lời nhắc chớ quyết vội khi thông tin chưa sáng rõ.',
  ],
  explaining: [
    'Tiên Sinh tách ý chính ra để bạn dễ đọc: phần nào thuận thì phát huy, phần nào chênh thì phòng bị.',
    'Mỗi cung chỉ kể một lát cắt — ghép chung với Bát Tự và bối cảnh thực tế sẽ rõ nhất.',
    'Bạn có thể bấm hỏi Tiên Sinh sâu hơn ngay từ mục này nếu muốn đối chiếu thêm.',
  ],
} as const;

export function getLifeCardCompanionLine(
  tone: 'auspicious' | 'caution' | 'explaining',
  topic?: string,
): { mood: TienSinhMood; message: string } {
  const pool = TIEN_SINH_LIFE_CARD_SCRIPTS[tone] ?? TIEN_SINH_LIFE_CARD_SCRIPTS.explaining;
  const idx = topic
    ? Math.abs(Array.from(topic).reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) % pool.length
    : 0;
  const base = pool[idx] ?? pool[0];
  const message = topic?.trim() ? `${topic.trim()}: ${base}` : base;
  return { mood: tone, message };
}

export const TIEN_SINH_SCHOLAR_TIPS: readonly string[] = [
  'Xem lá số như xem dự báo thời tiết: mang ô khi trời dễ mưa, ra khơi khi gió thuận.',
  'Cung xấu hay tốt đều đổi sắc theo lựa chọn và cách rèn mình mỗi ngày.',
  'Giờ sinh chưa chắc chắn thì đừng gượng ép — khảo giờ hoặc dùng Bát Tự 3 trụ vẫn sáng rõ.',
  'Lưu niên gợi nhịp chung cả năm; quyết định nhỏ hàng tuần vẫn nằm trong tay bạn.',
  'Đọc chậm một cung quan trọng còn hữu ích hơn lướt vội cả chục nhận định chung chung.',
  'Khi gặp việc lớn, hãy đối chiếu đồng thời Tài Bạch, Quan Lộc và Phúc Đức.',
  'Một lời khuyên đúng lúc đáng giá hơn mười lời phán chắc nịch về tương lai.',
  'Tĩnh tâm trước khi hỏi sẽ giúp câu trả lời chạm đúng điều bạn thực sự băn khoăn.',
];

export function getRandomScholarTip(seed?: number): string {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const idx = ((Math.floor(seed) % TIEN_SINH_SCHOLAR_TIPS.length) + TIEN_SINH_SCHOLAR_TIPS.length) % TIEN_SINH_SCHOLAR_TIPS.length;
    return TIEN_SINH_SCHOLAR_TIPS[idx] ?? TIEN_SINH_SCHOLAR_TIPS[0];
  }
  const idx = Math.floor(Math.random() * TIEN_SINH_SCHOLAR_TIPS.length);
  return TIEN_SINH_SCHOLAR_TIPS[idx] ?? TIEN_SINH_SCHOLAR_TIPS[0];
}
