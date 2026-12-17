/**
 * Tier 2 Rule Module — Palace Context Evaluator (Tân Biên II).
 * Strict DAG Invariant: imports ONLY Tier 0 + Tier 1 (0 cross-rule imports).
 */
import {
  AUXILIARY_RULES_DATA as auxiliaryRules,
  formatBrightnessVi,
  getTanBienPhaToaiBranch,
  matchDirectPairReading,
  resolveNatalYearBranchIndex,
} from '../helpers/palaceHelpers.js';

// Section numbers refer to part II of the local Tân Biên. These are modern
// paraphrases, not scores. A star seen across the chart cannot satisfy a conjunction.
type Star = { name: string; brightness?: string | null | undefined; sihuaTransform?: string | null | undefined };
type Place = {
  palaceName: string; branchIndex: number;
  majorStars: readonly Star[]; minorStars: readonly Star[];
  tuanTrung?: boolean | undefined; trietLo?: boolean | undefined;
  thaiTueLabel?: string | null | undefined;
};
// Scoring inventory is tested against the solver. Membership indicates a
// generic factor, never proof of a named combination or a prediction.
const six = new Set(['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp']);
const pressures = new Set('Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Thiên Hình|Thiên Riêu|Đại Hao|Tiểu Hao|Cô Thần|Quả Tú|Phục Binh|Kiếp Sát|Thiên Không|Bạch Hổ|Tang Môn|Thiên Khốc|Thiên Hư|Quan Phù|Điếu Khách|Phá Toái|Hóa Kỵ'.split('|'));
const supports = new Set('Lộc Tồn|Thiên Mã|Tả Phụ|Hữu Bật|Văn Xương|Văn Khúc|Thiên Khôi|Thiên Việt|Hồng Loan|Thiên Hỷ|Thiên Quan|Thiên Phúc|Long Trì|Phượng Các|Quốc Ấn|Đường Phù|Hóa Lộc|Hóa Quyền|Hóa Khoa|Ân Quang|Thiên Quý|Tam Thai|Bát Tọa|Thai Phụ|Phong Cáo|Thiên Tài|Thiên Thọ|Giải Thần|Thiên Giải|Địa Giải'.split('|'));
const topics: Record<string, string> = {
  'Mệnh': 'cách bạn quyết định khi chịu áp lực',
  'Phụ Mẫu': 'khoảng cách giữa mong muốn của bạn và kỳ vọng của cha mẹ',
  'Phúc Đức': 'sự gắn bó với họ hàng khi sống xa nhau',
  'Điền Trạch': 'khả năng giữ nơi ở ổn định khi hoàn cảnh thay đổi',
  'Quan Lộc': 'sự khác biệt giữa nhận thêm trách nhiệm và được ghi nhận',
  'Nô Bộc': 'mức độ tin cậy của cộng sự khi công việc gặp khó',
  'Thiên Di': 'phản ứng của người khác khi bạn bước vào một nhóm mới',
  'Tật Ách': 'thời gian nghỉ ngơi khi lịch làm việc thay đổi',
  'Tài Bạch': 'khoảng cách giữa khoản kiếm được và phần thực sự giữ lại',
  'Tử Tức': 'cách lắng nghe khi hai thế hệ có lựa chọn khác nhau',
  'Phu Thê': 'cách hai người xử lý bất đồng',
  'Huynh Đệ': 'cách anh chị em chia sẻ việc gia đình',
};

function inspect(p: Place, label: string, tanBienPhaToaiBranch: number | null) {
  const normBranch = ((Math.trunc(p.branchIndex) % 12) + 12) % 12;
  const rawStars = [...p.majorStars, ...p.minorStars];
  const stars =
    tanBienPhaToaiBranch !== null
      ? [
          ...rawStars.filter((s) => s.name !== 'Phá Toái' || normBranch === tanBienPhaToaiBranch),
          ...(normBranch === tanBienPhaToaiBranch && !rawStars.some((s) => s.name === 'Phá Toái')
            ? [{ name: 'Phá Toái' }]
            : []),
        ]
      : rawStars;
  const names = new Set(stars.flatMap((s) => s.sihuaTransform ? [s.name, s.sihuaTransform] : [s.name]));
  const flags = [p.tuanTrung && 'Tuần', p.trietLo && 'Triệt'].filter(Boolean).join(' và ');
  const list = stars.map((s) => [s.name, formatBrightnessVi(s.brightness), s.sihuaTransform].filter(Boolean).join(' '));
  return {
    names, flags, title: label + ' ' + p.palaceName,
    pressure: [...names].filter((n) => pressures.has(n)),
    support: [...names].filter((n) => supports.has(n)),
    detail: [label + ' ' + p.palaceName, !p.majorStars.length && 'vô chính diệu', ...list, flags].filter(Boolean).join(' · '),
  };
}

type Note = [section: string, text: string];
function directNotes(p: Place, name: string, local: ReturnType<typeof inspect>): Note[] {
  const out: Note[] = [];
  const add = (section: string, text: string) => out.push([section, text]);
  const has = (...stars: string[]) => stars.every((s) => local.names.has(s));
  const major = (s: string) => p.majorStars.some((x) => x.name === s);
  // Đơn thủ refers to a single major star. Auxiliary stars remain relevant.
  const single = (star: string, ...branches: number[]) =>
    p.majorStars.length === 1 && major(star) && branches.includes(p.branchIndex);
  const gate = single('Cự Môn', 0, 6, 11);
  const change = single('Phá Quân', 0, 6);
  const desire = single('Tham Lang', 4, 10);
  const integrity = single('Liêm Trinh', 2, 8);
  const seven = major('Thất Sát');
  const solo = seven && p.majorStars.length === 1;
  const tiger = solo && [2, 8].includes(p.branchIndex);
  const rat = solo && [0, 6].includes(p.branchIndex);
  const empty = !p.majorStars.length;
  const blades = has('Kình Dương') || has('Đà La');
  const blocked = !!local.flags;
  const pair = matchDirectPairReading(p, name);
  if (pair) add(pair[4], pair[5]);
  const dual = (a: string, b: string) => p.majorStars.length === 2 && major(a) && major(b);
  const sunMoon = dual('Thái Dương', 'Thái Âm') && [1, 7].includes(p.branchIndex);
  const sunGate = dual('Thái Dương', 'Cự Môn') && [2, 8].includes(p.branchIndex);
  const moonPlan = dual('Thiên Cơ', 'Thái Âm') && [2, 8].includes(p.branchIndex);
  const dan = p.branchIndex === 2;
  switch (name) {
    case 'Mệnh':
      if (p.majorStars.some((s) => s.name === 'Tham Lang' && (s.brightness === 'Miếu' || s.brightness === 'Vượng'))) {
        if (has('Linh Tinh')) add('4.2.9', 'Khả năng tính đường đi nước bước có thể bộc lộ khi cần xử lý việc khó.');
        if (has('Hỏa Tinh')) add('4.2.9', 'Bạn có thể được chú ý khi đứng ra gánh vác việc khó.');
      }
      if (!pair && seven) add('4.2.13', 'Bạn có thể muốn giải quyết việc khó thật nhanh, đôi khi sốt ruột khi người khác cần thêm thời gian.');
      break;
    case 'Phụ Mẫu':
      if (moonPlan) add('5.2.6', dan ? 'Gia đình có thể lo được vật chất nhưng bạn vẫn ít có dịp gần một trong hai người.' : 'Cha mẹ có thể có điều kiện hỗ trợ bạn về vật chất.');
      if (sunGate) add('5.2.10', dan ? 'Nền tảng của cha mẹ có thể giúp bạn khi bắt đầu tự lập.' : 'Cha mẹ có thể phải vất vả nhiều, nên cần trao đổi về phần việc mỗi người có thể đảm đương.');
      if (gate) add('5.2.10', 'Cha mẹ có thể đủ khả năng hỗ trợ bạn mà vẫn khác quan điểm với bạn.');
      if (desire) add('5.2.9', 'Điều kiện của cha mẹ không cho biết bạn sẽ nhận được bao nhiêu hỗ trợ.');
      if (integrity) add('5.2.2', 'Dù không gần nhau thường xuyên, điều cha mẹ truyền lại có thể là cách sống hơn là vật chất.');
      if (single('Phá Quân', 4, 10)) add('5.2.14', 'Áp lực mưu sinh trong gia đình có thể đi cùng những bất đồng giữa cha mẹ và con.');
      if (!pair && (seven || blades)) add(seven ? '5.2.13' : '5.2.15', 'Cha mẹ có thể hỗ trợ bạn mà vẫn bất đồng về những lựa chọn riêng.');
      if (blocked) add('5.2.30', 'Cần tách chuyện gần gũi với cha mẹ khỏi điều kiện vật chất của gia đình.');
      break;
    case 'Phúc Đức':
      if (moonPlan) add('6.1.8', dan ? 'Khi tự lập, bạn có thể không nhận được nhiều hỗ trợ như kỳ vọng.' : 'Điều kiện của họ hàng có thể là một chỗ dựa cho gia đình.');
      if (dual('Vũ Khúc', 'Tham Lang') && [1, 7].includes(p.branchIndex) && (has('Hỏa Tinh') || has('Linh Tinh')))
        add('6.1.45', 'Ở tổ hợp này, sách nhấn mạnh nền tảng thuận lợi của họ hàng.');
      if (major('Cự Môn') && has('Hóa Kỵ')) add('6.1.46', 'Quan hệ họ hàng có thể căng thẳng khi bất đồng kéo dài.');

      if (gate) add('6.1.10', 'Cảm giác an tâm có thể rõ hơn khi cuộc sống dần ổn định về sau.');
      if (change) add('6.1.14', 'Lập nghiệp xa quê vẫn có thể phù hợp dù bạn có chỗ dựa từ gia đình.');
      if (desire) add('6.1.9', 'Sự thư thái có thể đến rõ hơn ở giai đoạn sau của cuộc đời.');
      if (!pair && (tiger || (seven && major('Tử Vi')))) add('6.1.13', 'Lập nghiệp xa quê vẫn có thể đi cùng sự nâng đỡ từ nền tảng gia đình.');
      if (blocked) add(empty ? '6.1.61' : '6.1.36', empty ? 'Khi cung trống chính tinh, sách xem đây là một điểm hỗ trợ riêng, không dùng để suy tuổi thọ.' : 'Cần xét lại mức gắn kết với họ hàng khi mỗi người lập nghiệp một nơi.');
      break;
    case 'Điền Trạch':
      if (p.tuanTrung && p.trietLo) {
        out.length = 0; // 7.33 explicitly subordinates the usual resident-star reading.
        add('7.33', 'Khi cả hai yếu tố cùng án ngữ, chỗ ở có thể thay đổi nhiều lần. Hãy tách phần tự gây dựng khỏi phần gia đình có thể để lại.');
        break;
      }
      if (empty && blocked) {
        add('7.63', 'Bạn có thể trải qua vài lần thay đổi chỗ ở trước khi ổn định.');
        break;
      }
      if (moonPlan) add('7.8', dan ? 'Nền tảng nhà đất ở mức vừa phải, nên xem phần nào bạn có thể tự lo.' : 'Bạn có thể có nhiều lựa chọn khi tính chuyện nhà ở.');
      if (sunGate) add('7.5', dan ? 'Giữ nơi ở gia đình để lại có thể là một lợi thế.' : 'Bạn có thể rời nơi ở của gia đình trước khi tự ổn định chỗ ở.');
      if (gate) add('7.9', 'Bạn có thể phải tự lo nơi ở xa quê dù gia đình có sẵn nhà đất.');
      if (change) add('7.14', 'Tạo lập nơi ở nhanh và giữ được tài sản lâu dài là hai việc khác nhau.');
      if (desire) add('7.8', 'Rời nơi ở của gia đình có thể là bước đầu để bạn tự gây dựng chỗ ở riêng.');
      if (integrity) add('7.2', 'Ngay cả khi gia đình có nhà đất, bạn vẫn có thể phải tự lo chỗ ở.');
      if (dual('Thiên Cơ', 'Cự Môn') && [3, 9].includes(p.branchIndex)) add('7.9', p.branchIndex === 3 ? 'Gia đình có thể góp một phần vào nền tảng nhà đất.' : 'Bạn có thể phải tự lo nơi ở thay vì tiếp nối phần gia đình để lại.');

      if (!pair && seven && major('Tử Vi')) add('7.13', 'Được gia đình để lại nhà đất và giữ được lâu dài là hai chuyện khác nhau.');
      if (tiger || rat) add('7.13', rat ? 'Chỗ ở có thể thay đổi nhiều trước khi bạn tự tạo được nơi ở ổn định.' : 'Việc tự gây dựng nơi ở nổi bật hơn trông đợi vào phần được để lại.');
      if (blocked) add('7.32', 'Cần xét lại khả năng tiếp nhận và duy trì tài sản gia đình trước khi dựa vào các dấu hiệu thuận.');
      break;
    case 'Quan Lộc':
      if (moonPlan && dan) add('8.6', 'Bạn có thể mất thêm thời gian và phải vượt qua vài trở ngại trước khi tìm được hướng nghề phù hợp.');
      if (major('Tham Lang') && has('Hỏa Tinh') && [1, 4, 7, 10].includes(p.branchIndex))
        add('19.2.9', 'Sách xem đây là một điểm thuận về công danh khi có cơ hội thể hiện năng lực.');

      if (change) add('8.14', 'Bạn có thể làm tốt việc khó trong lúc biến động, dù vị trí công việc chưa chắc ổn định.');
      if (single('Cự Môn', 0, 6)) add('8.10', 'Công việc cần giải thích, giảng dạy hoặc tổ chức nhóm có thể giúp bạn phát huy khả năng diễn đạt.');
      if (single('Cự Môn', 11)) add('8.10', 'Được giao vai trò lớn sớm chưa chắc là lý do để tiếp tục nhận thêm trách nhiệm.');
      if (desire) add('8.9', 'Bạn có thể phát huy năng lực trong công việc kinh doanh hoặc điều hành.');
      if (single('Tham Lang', 0, 6)) add('8.9', 'Công việc có thể thay đổi vị trí nhiều lần. Hãy phân biệt chức danh và quyền quyết định thực tế.');
      if (integrity) add('8.2', 'Bạn có thể được giao quyền điều phối nhiều đầu việc cùng lúc.');
      if (sunMoon) add('8.5', blocked ? 'Trong trường hợp này, bạn có thể vượt trở ngại ban đầu và dần được ghi nhận trong công việc.' : 'Có năng lực nhưng bạn có thể gặp khó khi tìm vị trí phù hợp lúc mới đi làm.');
      if (sunGate) add('8.5', dan ? 'Bạn có thể phát huy khả năng lập luận khi công việc đòi hỏi phân xử đúng sai.' : 'Vị trí dễ thay đổi, nhất là khi có tranh cãi về trách nhiệm.');

      if (has('Thiên Đồng', 'Thái Âm', 'Kình Dương') && p.branchIndex === 6) add('8.25', 'Khả năng gánh việc khó trong hoàn cảnh biến động là điểm đáng chú ý của tổ hợp này tại Ngọ.');
      if (has('Kình Dương', 'Lực Sĩ')) add('8.32', 'Công sức bỏ ra có thể chưa được ghi nhận tương xứng.');
      if (!pair && seven && major('Liêm Trinh')) add('8.13', 'Cơ hội lên nhanh cũng có thể đi cùng thay đổi vị trí bất ngờ.');
      if (rat || tiger) add('8.13', rat ? 'Ngay khi công việc tiến triển, bạn vẫn có thể gặp trở ngại bất ngờ.' : 'Bạn có thể bộc lộ năng lực rõ hơn khi nhận việc người khác thấy khó.');
      if (empty && blocked) add('8.45', 'Cơ hội tiến nhanh sau trở ngại ban đầu chưa bảo đảm vị trí lâu dài.');
      break;
    case 'Nô Bộc':
      if (has('Văn Xương') || has('Văn Khúc')) add('9.2.1', 'Bạn bè và cộng sự thường có học thức hoặc nền tảng chuyên môn; nên ưu tiên kết giao người minh bạch.');
      if (has('Thiên Khôi') || has('Thiên Việt')) add('9.2.1', 'Dễ kết giao với người có uy tín hoặc vị thế xã hội; cần giữ chuẩn mực hợp tác rõ ràng.');
      if ((has('Tả Phụ') || has('Hữu Bật')) && !has('Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp'))
        add('9.2.2', 'Có người hỗ trợ và cộng tác gần gũi; nên đối chiếu thêm sáng tối bản cung để phân quyền phù hợp.');
      if (has('Lộc Tồn')) add('9.2.3', 'Vòng bạn bè và cộng sự thường tinh gọn; việc chọn người tin cậy cần thời gian nên thiên về tự chủ.');
      if (has('Hóa Kỵ')) add('9.2.5', 'Khi phân công việc, hãy thống nhất cách phản hồi để tránh hiểu lầm giữa cộng sự.');
      if (has('Đại Hao') || has('Tiểu Hao')) add('9.2.6', 'Nhân sự hỗ trợ và quan hệ bạn bè dễ biến động; cần minh bạch thỏa thuận và ngân sách chung.');
      if (has('Thiên Khốc') || has('Thiên Hư')) add('9.2.7', 'Người hỗ trợ dễ mang tâm lý thiệt thòi hoặc bất mãn ngầm nếu thiếu phản hồi kịp thời.');
      if (has('Tướng Quân')) add('9.2.8', 'Cộng sự có cá tính mạnh và tính chủ động cao, dễ vượt ranh giới vai trò nếu không thống nhất quyền hạn sớm.');
      if (has('Phục Binh')) add('9.2.9', 'Cần kiểm chứng thông tin và điều khoản hợp tác rõ ràng để phòng yếu tố ẩn sau bề mặt.');
      if (has('Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp')) add('9.2.12', 'Sách lưu ý rủi ro bị lừa trong quan hệ bạn bè hoặc cộng sự. Khi cùng làm việc, hãy xác nhận trách nhiệm và kiểm tra cam kết.');
      if (solo) add('9.1.13', 'Cộng sự và bạn bè quyết đoán, hành động nhanh; hợp khi phân mục tiêu rành mạch và tránh để cái tôi lấn át.');
      if (change) add('9.1.14', 'Quan hệ hợp tác dễ xoay chuyển theo từng giai đoạn công việc; nên giữ phương án dự phòng nhân sự.');
      if (gate) add('9.1.10', 'Khi trao đổi với bạn bè hoặc cộng sự, nên chốt thỏa thuận cụ thể để hạn chế tranh luận kéo dài.');
      if (single('Tử Vi', 0, 6) || single('Thiên Phủ', 1, 3, 5, 7, 9, 11))
        add('9.1.1', 'Vòng giao lưu quy tụ người chững chạc, có kinh nghiệm; giữ sự tôn trọng ranh giới giúp hợp tác bền lâu.');
      if (
        (blades || has('Địa Không') || has('Địa Kiếp') || has('Hỏa Tinh') || has('Linh Tinh') || has('Thiên Hình')) &&
        !has('Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp')
      ) {
        add('9.1.15', 'Khi có sát tinh tọa thủ tại Nô Bộc, cần tách bạch tình cảm thân quen với cam kết công việc để hạn chế va chạm.');
      }
      if (blocked) add('9.2.11', 'Tìm được cộng sự và giữ được quan hệ hợp tác lâu dài là hai việc khác nhau.');
      break;
    case 'Thiên Di':
      if (has('Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp'))
        out.unshift(['10.28', 'Sách lưu ý trở ngại do người ngoài gây ra. Khi hợp tác với người mới, hãy kiểm tra thông tin và cam kết.']);
      if (sunMoon && (has('Hóa Kỵ') || p.tuanTrung || p.trietLo))
        out.unshift(['10.5', 'Trong trường hợp này, môi trường bên ngoài có thể giúp bạn được ghi nhận nhiều hơn.']);
      if (moonPlan) add('10.6', dan ? 'Công việc bên ngoài có thể thuận lợi nhưng vẫn có sự cạnh tranh. Hãy cân nhắc thời gian xa nhà.' : 'Bạn có thể tạo thiện cảm khi làm việc với khách hàng mới.');
      if (dual('Vũ Khúc', 'Thiên Phủ') && [0, 6].includes(p.branchIndex)) add('10.7', 'Khi bước vào môi trường mới, bạn có thể được người khác tin cậy và hỗ trợ.');
      if (gate) add('10.10', 'Khi gặp người mới, cách bạn trình bày có thể giúp người khác tin tưởng.');
      if (single('Cự Môn', 4, 5, 10)) add('10.10', 'Khi làm việc với người chưa quen, hãy làm rõ thỏa thuận để tránh tranh cãi.');
      if (change) add('10.14', 'Được người ngoài nể trọng chưa có nghĩa là mọi việc khi đi xa đều thuận.');
      if (desire || integrity) add(desire ? '10.9' : '10.2', 'Khi ra ngoài làm việc, bạn có thể gặp người sẵn lòng hỗ trợ.');
      if (!pair && (tiger || (seven && major('Tử Vi')))) add('10.13', 'Khi ra ngoài, lời nói của bạn có thể có trọng lượng trong nhóm.');
      if (rat || blades) add(rat ? '10.13' : '10.14', 'Được chú ý khi ra ngoài chưa bảo đảm mọi cuộc gặp đều thuận lợi.');
      if (blocked && !(sunMoon && (p.tuanTrung || p.trietLo))) add('10.27', 'Khi đổi môi trường, hãy chừa thời gian cho những việc ngoài dự tính.');
      break;
    case 'Tật Ách':
      if (blocked || seven) add(blocked ? '11.1.10' : '11.2.11', 'Lá số không thể xác định bệnh hay bảo đảm sức khỏe.');
      break;
    case 'Tài Bạch':
      if (gate) add('12.10', 'Bạn có thể tự tìm ra nguồn thu khi thị trường thay đổi và nhiều người cùng cạnh tranh.');
      if (single('Cự Môn', 4, 5, 10)) add('12.10', 'Thu nhập có thể lên xuống, vì vậy một tháng dư dả chưa đại diện cho cả năm.');
      if (single('Phá Quân', 4, 10)) add('12.14', 'Dòng tiền có thể thay đổi mạnh giữa các đợt thu và chi.');
      if (single('Phá Quân', 2, 8)) add('12.14', 'Bạn có thể gặp lúc chi nhiều hơn thu dù đã bỏ công tìm thêm việc.');
      if (integrity) add('12.2', 'Bạn có thể phải cạnh tranh nhiều để kiếm tiền và tích lũy từng bước.');
      if (desire) add('12.9', 'Có thể xuất hiện nguồn thu bất ngờ, nhưng chưa đủ căn cứ để xem đó là khoản đều đặn.');
      if (single('Tham Lang', 0, 6, 2, 8)) add('12.9', 'Bạn có thể kiếm được tiền nhưng khó giữ lại sau khi chi tiêu.');
      if (sunMoon) add('12.5', blocked || has('Hóa Kỵ') ? 'Trong trường hợp này, khả năng tích lũy có thể cải thiện sau thời gian đầu ít dư dả.' : 'Nguồn thu có thể tăng dần sau giai đoạn khởi đầu khiêm tốn.');
      if (sunGate) add('12.10', dan ? 'Việc tìm nguồn thu có thể khá thuận lợi.' : 'Bạn có thể phải xoay xở nhiều trước khi thu nhập ổn định.');
      if (moonPlan) add('12.6', dan ? 'Nguồn thu có thể đến chậm và không đều.' : 'Bạn có thể tự tạo nguồn thu dù vốn khởi đầu ít.');

      if (rat || has('Hỏa Tinh') || has('Linh Tinh')) add(rat ? '12.13' : '12.16', 'Tiền có thể đến nhanh rồi lại phải chi ngay. Hãy nhìn phần còn lại sau các khoản chi.');
      if (seven && major('Vũ Khúc')) add('12.13', 'Khi tự gây dựng nguồn thu, giai đoạn đầu có thể vất vả hơn về sau.');
      if (!pair && seven && major('Liêm Trinh')) add('12.13', 'Cơ hội kiếm tiền trong lúc biến động cũng có thể kéo theo rủi ro.');
      if (blocked && !sunMoon) add(empty ? '12.56' : '12.34', empty ? 'Khi không có chính tinh, sách lưu ý khả năng kiếm tiền cải thiện sau giai đoạn đầu khó khăn.' : 'Cần xét lại cả khả năng kiếm và giữ tiền, kể cả khi có nhiều sao sáng.');
      break;
    case 'Tử Tức':
      if (!pair && seven && major('Tử Vi')) add('13.3.13', 'Khi con sống xa gia đình, hai thế hệ có thể cần chủ động dành thời gian cho nhau.');
      if (blocked || blades || has('Địa Không') || has('Địa Kiếp')) add(blocked ? '13.3.45' : '13.3.14', 'Nên để ý khác biệt giữa các thế hệ, tránh suy đoán số con hay khả năng sinh con.');
      break;
    case 'Phu Thê':
      if (gate) add('14.10', 'Hai người có thể được xem là đẹp đôi nhưng vẫn thường bất đồng khi quyết định việc chung.');
      if (change || single('Phá Quân', 4, 10)) add('14.14', 'Dù điều kiện sống thuận lợi, hai người vẫn nên dành thời gian hiểu nhau trước khi cam kết.');
      if (desire) add('14.9', 'Năng lực của người bạn đời và sự tin tưởng giữa hai người là hai chuyện cần xét riêng.');
      if (single('Tham Lang', 0, 2, 6, 8)) add('14.9', 'Cả hai nên nói rõ mong đợi về sự tin cậy trước khi tiến tới cam kết lâu dài.');
      if (sunGate) add('14.5', dan ? 'Hai người có thể xây dựng cuộc sống đủ đầy nhưng vẫn thường tranh luận.' : 'Hai người nên dành thời gian tìm hiểu trước khi quyết định gắn bó.');
      if (moonPlan) add('14.6', dan ? 'Cả hai có năng lực nhưng việc đi đến hôn nhân có thể gặp trở ngại.' : 'Hai người có thể cùng phát huy năng lực khi xây dựng gia đình.');

      if (has('Cự Môn', 'Hỏa Tinh', 'Linh Tinh')) add('14.36', 'Có nhiều cơ hội làm quen chưa chắc đã dễ tìm được người phù hợp.');
      if (blocked) add(major('Phá Quân') ? '14.35' : '14.34', 'Nên dành thời gian hiểu nhau trước khi cam kết. Không thể suy ra số lần kết hôn.');
      break;
    case 'Huynh Đệ':
      if (has('Tử Vi', 'Tả Phụ', 'Hữu Bật')) {
        const tang = has('Tang Môn');
        out.unshift(tang
          ? ['15.2.36', 'Anh chị em có thể tự lo được cuộc sống nhưng lại khó đồng thuận khi bàn việc chung.']
          : ['15.2.35', 'Anh chị em có thể thuận hòa khi chia sẻ trách nhiệm trong nhà.']);
      }
      if (blocked) add('15.2.34', 'Khi ở xa nhau, anh chị em có thể cần chủ động giữ liên lạc để tránh hiểu lầm.');
      if (sunGate) add('15.2.5', dan ? 'Anh chị em có thể tự lo được cuộc sống riêng.' : 'Khi sống xa nhau, anh chị em có thể cần chủ động trao đổi để tránh bất đồng.');
      if (gate || change) add(gate ? '15.2.10' : '15.2.14', 'Dù mỗi người có cuộc sống riêng ổn định, anh chị em vẫn có thể khó thống nhất việc nhà.');
      if (!pair && (rat || tiger || (seven && major('Liêm Trinh')))) add('15.2.13', 'Điều kiện sống của từng người và sự hòa thuận giữa anh chị em cần được xét riêng.');
      if (local.pressure.some((s) => six.has(s))) add('15.2.15', 'Dù có nhiều điểm thuận, anh chị em vẫn có thể bất đồng khi giải quyết việc chung.');
  }
  return out;
}

// Distinguish hợp chiếu from xung chiếu, and both from a direct conjunction.
// A missing branch never establishes absence of a modifying star.
function menhNotes(
  p: Place,
  chart: readonly Place[],
  local: ReturnType<typeof inspect>,
  includeNamPhaiExceptions: boolean,
): Note[] {
  const notes: Note[] = [];
  const at = (offset: number) => chart.find((x) => x.branchIndex === (p.branchIndex + offset) % 12);
  const opposite = at(6);
  const trines = [at(4), at(8)];
  const linked = [...trines, opposite];
  const pair = (place: Place | undefined, a: string, b: string) => place?.majorStars.length === 2 &&
    [a, b].every((name) => place.majorStars.some((s) => s.name === name));
  const sees = (name: string) => linked.some((x) => x && [...x.majorStars, ...x.minorStars]
    .some((s) => s.name === name || s.sihuaTransform === name));
  const brightTrine = (name: string) => trines.some((x) => x?.majorStars.some((s) =>
    s.name === name && ['Miếu', 'Vượng', 'Đắc'].includes(s.brightness ?? '')));
  const here = (name: string) => local.names.has(name);
  if ([2, 8].includes(p.branchIndex) && pair(p, 'Tử Vi', 'Thiên Phủ') && sees('Tả Phụ') && sees('Hữu Bật'))
    notes.push(['4.2.1', 'Khi có người cùng gánh trách nhiệm, bạn có thêm điều kiện để phát huy khả năng điều phối.']);
  if ([2, 8].includes(p.branchIndex) && pair(p, 'Thiên Cơ', 'Thái Âm') && sees('Văn Xương') && sees('Thiên Riêu'))
    notes.push(['4.2.6', 'Sách nhắc đến thiên hướng thơ văn khi Văn Xương và Thiên Riêu cùng chiếu về. Bạn có thể tự đối chiếu qua sở thích viết lách.']);
  if ([1, 7].includes(p.branchIndex) && pair(p, 'Liêm Trinh', 'Thất Sát'))
    notes.push(['4.2.13', 'Bạn có thể dám nhận việc khó và nghĩ trước các bước cần làm. Điều này chưa nói lên chức vụ của bạn.']);
  if ([3, 9].includes(p.branchIndex) && pair(p, 'Thiên Cơ', 'Cự Môn'))
    notes.push(['4.2.10', 'Cặp sao này chưa cho biết bạn hợp nghề nào. Sách còn phân biệt theo năm sinh khi bàn về trách nhiệm và địa vị.']);
  if (p.branchIndex === 1 && pair(p, 'Tử Vi', 'Phá Quân') && linked.every(Boolean) && !sees('Tả Phụ') && !sees('Hữu Bật') && !here('Tả Phụ') && !here('Hữu Bật'))
    notes.push(['4.2.1', 'Khi ít người hỗ trợ, hãy kiểm tra xem bạn có đang phải tự quyết quá nhiều việc hay không.']);
  if (p.branchIndex === 0 && pair(p, 'Vũ Khúc', 'Thiên Phủ') && local.flags)
    notes.push(['4.2.7', 'Sách phân biệt theo năm sinh. Chỉ riêng cặp sao và yếu tố án ngữ chưa đủ để kết luận về khả năng giữ tiền.']);
  if (!p.majorStars.length && brightTrine('Thái Dương') && brightTrine('Thái Âm')) {
    notes.push(['4.2.5', local.flags
      ? 'Bạn có thể nắm ý nhanh từ vài ví dụ. Trong trường hợp này, sách xem yếu tố án ngữ tại Mệnh là điểm hỗ trợ thêm.'
      : 'Bạn có thể nắm ý nhanh, suy ra cách giải quyết mới từ vài ví dụ đã biết.']);
  }
  if ([1, 7].includes(p.branchIndex) && pair(p, 'Thái Dương', 'Thái Âm')) {
    const letters = ['Thiên Quý', 'Ân Quang', 'Văn Xương', 'Văn Khúc'].every(sees);
    notes.push(['4.2.5', local.flags
      ? letters ? 'Viết lách có thể là cách bạn gây dựng uy tín khi được trao trách nhiệm.'
        : 'Riêng trường hợp này, sách xem yếu tố án ngữ là điểm hỗ trợ. Cần xét thêm các sao chiếu về trước khi luận công danh.'
      : 'Cần xét cả sự hỗ trợ từ bên ngoài trước khi kết luận về khả năng được ghi nhận.']);
  }
  if ([2, 8].includes(p.branchIndex)) {
    if (pair(opposite, 'Cự Môn', 'Thái Dương')) notes.push(['4.2.10', p.branchIndex === 8
      ? 'Bạn có thể được ghi nhận về năng lực trước khi thu nhập theo kịp.'
      : 'Cơ hội được ghi nhận có thể đến từ môi trường bên ngoài.']);
    if (pair(p, 'Cự Môn', 'Thái Dương') && here('Lộc Tồn')) {
      if (includeNamPhaiExceptions) {
        local.support = local.support.filter((s) => s !== 'Lộc Tồn');
      }
      notes.push(['4.2.10', sees('Hóa Quyền') && sees('Phượng Các')
        ? 'Khi có thêm sự hỗ trợ từ bên ngoài, bạn có thể vừa được ghi nhận vừa cải thiện thu nhập.'
        : 'Có nguồn lực trong tay chưa chắc đã đạt điều mong muốn. Cần xét thêm quyền quyết định và sự hỗ trợ bên ngoài.']);
    }
  }
  if ([5, 11].includes(p.branchIndex) && pair(p, 'Tử Vi', 'Thất Sát')) {
    if (local.flags) notes.push(['4.2.1', 'Chức danh có thể lớn hơn quyền quyết định thực tế. Hãy xem bạn tự chủ được những việc gì.']);
    if (here('Hóa Quyền')) notes.push(['4.2.1', 'Khả năng đứng ra quyết định có thể giúp bạn gây dựng uy tín.']);
  }
  if ([4, 10].includes(p.branchIndex) && pair(p, 'Thiên Cơ', 'Thiên Lương'))
    notes.push(['4.2.6', 'Bạn có thể thích tìm hiểu nhiều lĩnh vực rồi so sánh các hướng đi trước khi chọn cách làm.']);
  if ([1, 7].includes(p.branchIndex) && pair(p, 'Vũ Khúc', 'Tham Lang')) {
    const concern = here('Địa Kiếp') && [...six].filter((s) => s !== 'Địa Kiếp' && sees(s)).length >= 2;
    notes.push(['4.2.4', concern
      ? 'Cần kiểm tra lại khả năng giữ thành quả khi nhiều trở ngại cùng xuất hiện, tránh mặc định càng về sau càng khá.'
      : 'Những khó khăn ban đầu về thu nhập chưa nói lên khả năng tích lũy lâu dài.']);
  }
  return notes;
}

// II 9.1 compares two groups. It does not say which star wins when
// a pair straddles two rows, or when brightness is mixed.
function friendNote(p: Place, chart: readonly Place[]): Note | undefined {
  const self = chart.find((other) => other.palaceName === 'Mệnh');
  if (!self) return;
  const classify = (place: Place) => {
    const stars = place.majorStars.length ? place.majorStars :
      chart.find((x) => x.branchIndex === (place.branchIndex + 6) % 12)?.majorStars;
    if (!stars?.length) return;
    const group = (s: Star) =>
      ['Thất Sát', 'Phá Quân', 'Liêm Trinh', 'Tham Lang'].includes(s.name) ? 'B' :
      ['Vũ Khúc', 'Thiên Tướng'].includes(s.name) ? 'C' :
      ['Tử Vi', 'Thiên Phủ', 'Cự Môn', 'Thái Dương', 'Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'].includes(s.name) ? 'A' : undefined;
    const groups = new Set(stars.map(group));
    const family = group(stars[0]!);
    if (!family || groups.size !== 1) return;
    const bright = stars.every((s) => ['Miếu', 'Vượng', 'Đắc'].includes(s.brightness ?? ''));
    if (!bright && !stars.every((s) => s.brightness === 'Hãm')) return;
    return { family, bright };
  };
  const m = classify(self), f = classify(p);
  if (!m || !f || m.family === f.family)
    return ['9.1', 'Chưa thể ghép Mệnh và cung bạn bè vào một hàng rõ ràng của bảng. Hãy xét từng mối quan hệ qua việc đã làm cùng nhau.'];
  if (p.tuanTrung || p.trietLo)
    return ['9.2.11', 'Khi có trở ngại trong việc tìm cộng sự, cần xét riêng khả năng hợp tác lâu dài, kể cả khi ban đầu rất ăn ý.'];
  if (!f.bright) return ['9.1', 'Bạn có thể khó duy trì một nhóm cộng sự ổn định. Hãy làm rõ ai theo việc đến cùng.'];
  if (m.family === 'B' && f.family === 'A') return ['9.1', m.bright
    ? 'Bạn có thể gặp người giỏi và có thiện chí nhưng vẫn bất đồng về cách làm.'
    : 'Khi công việc gặp khó, bạn có thể nhận được sự giúp đỡ từ bạn bè.'];
  if (m.family === 'A' && !m.bright && f.family === 'B')
    return ['9.1', 'Cộng sự có thể giúp việc đắc lực nhưng đôi khi quyết định thay bạn. Hãy thống nhất quyền hạn từ đầu.'];
  return ['9.1', 'Bạn có thể nhận được sự hỗ trợ thiết thực từ người cùng làm việc.'];
}

export interface PalaceContextOptions {
  includeNamPhaiExceptions?: boolean;
  lunarYearBranch?: string | number | undefined;
}

export function palaceContext(
  p: Place,
  chart: readonly Place[] = [],
  options?: PalaceContextOptions,
) {
  const includeNamPhaiExceptions = options?.includeNamPhaiExceptions ?? true;
  const name = p.palaceName === 'Giao Hữu' ? 'Nô Bộc' : p.palaceName;
  const yearBranchIdx = includeNamPhaiExceptions
    ? resolveNatalYearBranchIndex(chart.length > 0 ? chart : [p], options?.lunarYearBranch)
    : null;
  const tanBienPhaToaiBranch = yearBranchIdx !== null ? getTanBienPhaToaiBranch(yearBranchIdx) : null;
  const local = inspect(p, 'Tại', tanBienPhaToaiBranch);
  const linked = [4, 8, 6].flatMap((offset) => {
    const other = chart.find((x) => x.branchIndex === (p.branchIndex + offset) % 12);
    return other ? [inspect(other, (offset === 6 ? 'Xung chiếu' : 'Tam hợp') + ' từ', tanBienPhaToaiBranch)] : [];
  });
  // Sections 6.1.43, 10.5 and 12.5 are local Nam Phái Tân Biên exceptions only. Hóa Kỵ on another branch retains its own context.
  const exception = includeNamPhaiExceptions &&
    ['Tài Bạch', 'Thiên Di', 'Phúc Đức'].includes(name) && [1, 7].includes(p.branchIndex) &&
    p.majorStars.length === 2 && p.majorStars.every((s) => ['Thái Dương', 'Thái Âm'].includes(s.name)) &&
    local.names.has('Thái Dương') && local.names.has('Thái Âm') && local.names.has('Hóa Kỵ');
  if (exception) {
    local.pressure = local.pressure.filter((n) => n !== 'Hóa Kỵ');
    local.support.push('Hóa Kỵ theo mục ' + (name === 'Tài Bạch' ? '12.5' : name === 'Phúc Đức' ? '6.1.43' : '10.5'));
  }
  const notes = directNotes(p, name, local);
  if (name === 'Quan Lộc') {
    const majors = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'];
    const related = [local, ...linked];
    const meetsAll = (stars: string[]) => stars.every((star) => related.some((group) => group.names.has(star)));
    const performingArts = ['Hồng Loan', 'Đào Hoa', 'Thiên Riêu', 'Tấu Thư', 'Thiên Cơ', 'Vũ Khúc'];
    if (p.majorStars.some((star) => ['Thiên Cơ', 'Vũ Khúc'].includes(star.name)) && meetsAll(performingArts)) {
      notes.unshift(['8.36', 'Sách liên hệ tổ hợp này với múa, hát và sân khấu. Bạn có thể đối chiếu với sở thích hoặc kinh nghiệm biểu diễn của mình.']);
    }
    if (p.majorStars.some((star) => majors.includes(star.name)) && meetsAll([...majors, 'Tả Phụ', 'Hữu Bật'])) {
      if ([2, 4, 8, 10].includes(p.branchIndex) && meetsAll(['Văn Xương', 'Văn Khúc'])) {
        notes.unshift(['8.27', 'Sách liên hệ bộ sao này với nghề y hoặc dạy học. Nếu quan tâm, bạn có thể đối chiếu với sở thích và kinh nghiệm học tập thực tế.']);
      }
      if (meetsAll(['Hóa Khoa', 'Ân Quang', 'Thiên Quý', 'Thiên Quan', 'Thiên Phúc'])) {
        notes.unshift(['8.28', 'Sách liên hệ tổ hợp đầy đủ này với sự ghi nhận trong nghề y. Bạn có thể đối chiếu với sở thích, việc học và kinh nghiệm thực tế.']);
      }
    }
  }
  if (name === 'Nô Bộc') {
    const note = friendNote(p, chart);
    if (note && !notes.some(([section]) => section === note[0])) notes.unshift(note);
  }
  if (name === 'Mệnh') notes.unshift(...menhNotes(p, chart, local, includeNamPhaiExceptions));
  if (includeNamPhaiExceptions) {
    for (const [section] of notes) {
      const exceptions = ['4.2.9', '6.1.45', '19.2.9'].includes(section)
        ? ['Hỏa Tinh', 'Linh Tinh'].filter((star) => section !== '19.2.9' || star === 'Hỏa Tinh')
        : section === '8.25' ? ['Kình Dương'] : [];
      for (const star of exceptions) {
        if (!local.pressure.includes(star)) continue;
        local.pressure = local.pressure.filter((n) => n !== star);
        local.support.push(star + ' trong tổ hợp mục ' + section);
      }
    }
  }
  const solarPair = p.majorStars.length === 2 && [1, 7].includes(p.branchIndex) &&
    ['Thái Dương', 'Thái Âm'].every((star) => p.majorStars.some((s) => s.name === star));
  const brightLights = !p.majorStars.length && ['Thái Dương', 'Thái Âm'].every((star) =>
    chart.some((x) => [4, 6, 8].includes((x.branchIndex - p.branchIndex + 12) % 12) &&
      x.majorStars.some((s) => s.name === star && ['Miếu', 'Vượng', 'Đắc'].includes(s.brightness ?? ''))));
  if (brightLights && !(p.tuanTrung && p.trietLo && name === 'Điền Trạch')) {
    if (name === 'Quan Lộc') notes.unshift(['8.45', 'Sự hỗ trợ từ bên ngoài có thể giúp bạn vượt trở ngại ban đầu và được ghi nhận trong công việc.']);
    if (name === 'Điền Trạch') notes.unshift(['7.63', 'Bạn có thể tìm được cơ hội cải thiện chỗ ở sau giai đoạn đầu tự xoay xở.']);
    if (name === 'Tài Bạch') notes.unshift(['12.56', 'Quan hệ và công việc bên ngoài có thể mở thêm nguồn thu cho bạn.']);
  }
  const helpfulBlock = !!local.flags && (
    (brightLights && (name === 'Quan Lộc' || (name === 'Điền Trạch' && !(p.tuanTrung && p.trietLo)))) ||
    (solarPair && name === 'Thiên Di' && (!!p.tuanTrung || !!p.trietLo)) ||
    (solarPair && ['Mệnh', 'Quan Lộc', 'Tài Bạch'].includes(name)) ||
    (!p.majorStars.length && ['Phúc Đức', 'Tài Bạch'].includes(name)) ||
    (name === 'Mệnh' && !p.majorStars.length && notes.some(([section]) => section === '4.2.5'))
  );
  const directExceptions = [...pressures].filter((star) => local.names.has(star) && !local.pressure.includes(star));

  const adverseBlock = !!local.flags && !helpfulBlock && (
    ['Phu Thê', 'Tử Tức', 'Huynh Đệ'].includes(name) ||
    (name === 'Thiên Di' && !solarPair) || (name === 'Điền Trạch' && !!p.trietLo && !!p.tuanTrung) ||
    (name === 'Mệnh' && [5, 11].includes(p.branchIndex) && local.names.has('Tử Vi') && local.names.has('Thất Sát')));
  const remoteTrines = linked.filter((g) => g.title.startsWith('Tam hợp'));
  const trineGroups = [local, ...remoteTrines];
  const groups = [local, ...linked];
  for (const rule of auxiliaryRules) {
    if (name === 'Điền Trạch' && p.tuanTrung && p.trietLo) break;
    if (rule.palace !== name) continue;
    const clear840 = !p.tuanTrung && !p.trietLo && !local.names.has('Kình Dương') && !local.names.has('Hóa Kỵ');
    const matched = rule.section === '8.40'
      ? clear840 && (
          (local.names.has('Thiên Riêu') && local.names.has('Thiên Y') && remoteTrines.some((g) => g.names.has('Thiên Hình'))) ||
          (local.names.has('Thiên Hình') && remoteTrines.some((g) => g.names.has('Thiên Riêu') && g.names.has('Thiên Y')))
        )
      : rule.scope === 'tam_phuong'
        ? rule.stars.every((star) => groups.some((group) => group.names.has(star)))
        : rule.scope === 'tam_hop'
          ? rule.stars.every((star) => trineGroups.some((group) => group.names.has(star)))
          : rule.stars.every((star) => local.names.has(star));
    if (!matched) continue;
    if (rule.branches && !rule.branches.includes(p.branchIndex)) continue;
    if (notes.some(([section]) => section === rule.section)) continue;
    notes.push([rule.section, rule.text]);
  }
  const warning = notes.find(([section]) =>
    ['15.2.36', '9.2.12', '10.28', '7.33', '10.30', '10.33', '12.45', '12.50'].includes(section));
  const first = notes[0];
  const overview = first && warning && first !== warning
    ? [first[1], warning[1]].join(' ')
    : first?.[1];
  const pressure = groups.some((g) => g.pressure.length);
  const support = groups.some((g) => g.support.length);
  const limited = pressure || groups.some((g) => g.flags) || notes.length > 0;
  const linkedOnly = limited && !local.pressure.length && !local.flags && !notes.length;

  const focus = topics[name] ?? 'hoàn cảnh thực tế';
  const caution = limited ? (pressure && support ? 'Có cả yếu tố hỗ trợ và trở ngại. ' : '') +
    'Hãy để ý ' + focus + '.' : '';
  const basis = groups.map((g) => g.detail).join('. ');
  const reasons = groups.map((g) => [
    g.support.length && 'hỗ trợ từ ' + g.support.join(', '),
    g.pressure.length && 'cần lưu ý ' + g.pressure.join(', '),
    g.flags && 'có ' + g.flags,
  ].filter(Boolean).join(', ')).map((s, i) => s && groups[i]!.title + ' — ' + s).filter(Boolean);
  const references = notes.map(([section, text]) => text + ' (Tân Biên II, mục ' + section + ')').join(' ');
  return {
    tension: !!warning,
    adverseBlock,
    directExceptions,
    helpfulBlock,
    limited,
    linkedOnly,
    caution,
    focus,
    overview,
    basis,
    references,
    explanation: [
      references,
      ...reasons,
      linked.length < 3 && 'Chưa đủ dữ liệu tam hợp và xung chiếu.',
      !p.majorStars.length && 'Không tính chính tinh ở đối cung như một sao đồng cung.',
      name === 'Nô Bộc' && !chart.some((x) => x.palaceName === 'Mệnh') && 'Cần đối chiếu thêm Mệnh (mục 9.1).',
    ].filter(Boolean).join('. '),
  };
}
