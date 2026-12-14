import { palaceContext } from '../../../../../shared/palaceContext';
import { relationshipReading } from '../../../../../shared/relationship';
import type { WebPalaceViewModel } from '../../types/viewModels';
import { cueFor, suggestions } from './readingCopy';

// Page references identify the topic, not an attribution of modern advice.
const guides: Record<string, [number, string, string]> = {
  'Mệnh': [52, 'Khi cần quyết định nhanh, bạn thường dựa vào điều gì?', 'Đối chiếu một lần bạn tự quyết và một lần bạn nghe theo góp ý.'],
  'Phụ Mẫu': [124, 'Khi bạn cần hỗ trợ, gia đình thường góp ý hay trực tiếp giúp việc?', 'Thử nói rõ với người thân khi nào bạn cần lời khuyên và khi nào bạn chỉ muốn được lắng nghe.'],
  'Phúc Đức': [132, 'Nếp sống nào từ gia đình vẫn giúp bạn thấy bình tâm?', 'Nhớ lại một lần bạn vượt qua chuyện khó. Điều gì trong những giá trị được truyền lại đã giúp bạn?'],
  'Điền Trạch': [149, 'Bạn cần một nơi ở ổn định hay một không gian dễ thay đổi theo công việc?', 'Khi cân nhắc chỗ ở, tách nhu cầu sinh hoạt hằng ngày khỏi kỳ vọng tích lũy tài sản.'],
  'Quan Lộc': [158, 'Ở vai trò nào bạn làm việc hiệu quả nhất?', 'So sánh hai việc gần đây để tìm ra môi trường giúp bạn tập trung.'],
  'Nô Bộc': [168, 'Bạn thường tìm người bổ sung kỹ năng hay người có cùng cách làm?', 'Trước lần hợp tác tiếp theo, hãy thống nhất ai quyết định và ai chịu trách nhiệm.'],
  'Thiên Di': [174, 'Khi đến một nơi lạ, bạn chủ động làm quen hay quan sát trước?', 'So sánh cách bạn giới thiệu mình với người mới và cách bạn trò chuyện ở nhà.'],
  'Tật Ách': [181, 'Khi áp lực tăng, điều gì thay đổi trước trong nhịp ăn, ngủ và nghỉ của bạn?', 'Theo dõi thói quen của chính mình. Không dùng lá số để xác định bệnh hay thời điểm điều trị.'],
  'Tài Bạch': [190, 'Bạn thường giữ lại phần thu nhập nào cho các khoản phát sinh?', 'Đối chiếu một khoản chi dự kiến và một khoản ngoài kế hoạch.'],
  'Tử Tức': [198, 'Khi hướng dẫn người nhỏ tuổi, bạn thường làm mẫu hay để họ tự thử?', 'Hãy hỏi người trẻ muốn được hỗ trợ điều gì trước khi đặt kỳ vọng thay họ.'],
  'Phu Thê': [208, 'Trong một mối quan hệ, khi bất đồng bạn muốn trao đổi ngay hay cần thời gian?', 'Thử nói ra điều mình mong muốn thay vì đoán ý người kia.'],
  'Huynh Đệ': [217, 'Giữa anh chị em, ai thường đứng ra thu xếp việc chung?', 'Khi người thân nhờ giúp, nói rõ phần bạn có thể đảm nhận và phần cần chia sẻ.'],
};

const situations: Record<string, string> = {
  'Phụ Mẫu': 'khi nhận lời khuyên từ gia đình',
  'Phúc Đức': 'khi cân nhắc giữa nếp nhà và mong muốn riêng',
  'Điền Trạch': 'khi chọn nơi ở',
  'Nô Bộc': 'khi phân công trong nhóm',
  'Thiên Di': 'khi bước vào một môi trường mới',
  'Tử Tức': 'khi đồng hành cùng người trẻ',
  'Huynh Đệ': 'khi anh chị em cần hỗ trợ nhau',
};
const responses = {
  lead: 'đứng ra thu xếp mọi việc',
  plan: 'nghĩ trước vài phương án',
  listen: 'lắng nghe để giữ hòa khí',
  check: 'hỏi kỹ trước khi đồng ý',
  explore: 'thử một cách khác với thường lệ',
  protect: 'lo trước cho những người liên quan',
};
const questions = {
  lead: 'Bạn thường đứng ra quyết định hay đợi mọi người cùng thống nhất?',
  plan: 'Việc chuẩn bị nhiều phương án giúp bạn yên tâm hay khiến bạn chậm quyết định?',
  listen: 'Bạn có dễ bỏ qua nhu cầu của mình để giữ hòa khí?',
  check: 'Khi nhận ra điều chưa hợp lý, bạn thường góp ý thế nào?',
  explore: 'Bạn có xu hướng thử cách mới ngay cả khi cách cũ vẫn hiệu quả?',
  protect: 'Bạn thường giúp đến đâu trước khi để người khác tự giải quyết?',
};

export function palaceGuide(p: WebPalaceViewModel) {
  return chartPalaceGuide(p, []);
}

export function chartPalaceGuide(p: WebPalaceViewModel, chart: readonly WebPalaceViewModel[]) {
  const reading = palaceContext(p, chart);
  const name = p.palaceName === 'Giao Hữu' ? 'Nô Bộc' : p.palaceName;
  const guide = guides[name];
  const cue = cueFor(p);
  const topic = name === 'Quan Lộc' ? 'work' : name === 'Phu Thê' ? 'love' : name === 'Tài Bạch' ? 'money' : undefined;
  const lead = (name === 'Mệnh' ? cue?.portrait : topic ? cue?.[topic] : undefined) ?? guide?.[1] ?? p.palaceName;
  const styles = cue ? responses[cue.approach] : '';
  const context = situations[name];
  const overview = context && cue
    ? `Bạn có xu hướng ${styles} ${context}.`
    : name === 'Tật Ách' && cue
      ? 'Khi lịch sinh hoạt thay đổi, hãy để ý điều gì thường chiếm mất thời gian nghỉ của bạn.'
      : lead;
  const question = !cue ? undefined
    : name === 'Tật Ách' ? suggestions[cue.approach].rest
    : context ? guide?.[1]
    : questions[cue.approach];
  const limits = {
    lead: 'Khi tự quyết quá nhanh, bạn dễ bỏ sót ý kiến khác.',
    plan: 'Nếu cứ tính thêm phương án, bạn có thể lỡ thời điểm cần quyết định.',
    listen: 'Để giữ hòa khí, đôi khi bạn ngại nói điều mình thật sự cần.',
    check: 'Hỏi dồn nhiều lần có thể khiến người khác cảm thấy bị nghi ngờ.',
    explore: 'Đổi hướng liên tục có thể khiến bạn khó theo đến cùng.',
    protect: 'Nhận quá nhiều trách nhiệm dễ khiến bạn thiếu thời gian cho mình.',
  };
  const caution = cue && context ? limits[cue.approach] : '';
  const action = (cue && (name === 'Mệnh' ? cue.action : topic ? suggestions[cue.approach][topic] : undefined)) ?? guide?.[2] ?? '';
  const stars = p.majorStars.length ? p.majorStars : p.borrowedMajorStars;
  const basis = stars.map(s => [s.name, s.brightness, s.sihuaTransform].filter(Boolean).join(' · ')).join(', ');
  const position = p.majorStars.length ? 'Sao tại cung' : 'Cung không có chính tinh, tham khảo đối cung';
  const conditions = [p.tuanTrung && 'Tuần', p.trietLo && 'Triệt'].filter(Boolean).join(' và ');
  const source = [
    basis ? position + ' · ' + basis + '.' : 'Chưa có đủ dữ kiện chính tinh để kết luận riêng.',
    conditions && 'Có ' + conditions + ', cần xét thêm các sao hội hợp trước khi kết luận.',
    p.majorStars.some(s => s.sihuaTransform === 'Hóa Quyền') && name === 'Quan Lộc' &&
      'Hóa Quyền tại Quan Lộc là một điểm thuận về vai trò điều phối (Tân Biên, phần II, mục 1.10).',
    p.majorStars.some(s => s.sihuaTransform === 'Hóa Lộc') && name === 'Tài Bạch' &&
      'Hóa Lộc tại Tài Bạch là một điểm thuận về tài lộc (Tân Biên, phần II, mục 1.10).',
    guide && 'Đối chiếu chủ đề trong Tử Vi Đẩu Số Tân Biên, phần II, mục ' + name + ' (từ trang ' + guide[0] + ').',
    !p.majorStars.length && name === 'Mệnh' && 'Mệnh vô chính diệu cần xét đối cung và các sao hội hợp (trang 31–32).',
    'Câu hỏi và gợi ý đời sống là diễn giải hiện đại để bạn tự đối chiếu.',
  ].filter(Boolean).join(' ');
  const relation = name === 'Phu Thê' ? relationshipReading(p) : undefined;
  return {
    overview: reading.overview ?? relation?.overview ?? overview, question, action,
    source: [relation?.source, source, reading.explanation, reading.basis].filter(Boolean).join(' '),
    caution: relation?.caution ?? (reading.caution || caution),
    mixed: !!relation || reading.limited,
    relationship: !!relation,
    linkedOnly: reading.linkedOnly && !relation,
  };
}

// Compare independent placements only. Borrowed stars would count the same evidence twice.
export function relatedReading(p: WebPalaceViewModel, chart: WebPalaceViewModel[]) {
  const current = cueFor(p);
  const links = [6, 4, 8].flatMap(offset => {
    const other = chart.find(x => x.branchIndex === (p.branchIndex + offset) % 12);
    if (!other?.majorStars.length || (!p.majorStars.length && offset === 6)) return [];
    const cue = cueFor(other);
    if (!cue) return [];
    const label = offset === 6 ? 'Đối cung' : 'Tam hợp';
    const stars = other.majorStars.map(s => s.name).join(', ');
    return [{ cue, other, basis: label + ' · ' + other.palaceName + ' (' + stars + ')' }];
  });
  if (!current || !links.length || p.palaceName === 'Tật Ách') return;
  const usable = links.filter(x => x.other.palaceName !== 'Tật Ách');
  const link = usable.find(x => x.cue.approach !== current.approach) ?? usable[0];
  if (!link) return;
  const context = (x: WebPalaceViewModel) => situations[x.palaceName] ?? ({
    'Giao Hữu': situations['Nô Bộc'], 'Mệnh': 'khi tự quyết việc riêng',
    'Quan Lộc': 'khi nhận một nhiệm vụ mới', 'Tài Bạch': 'khi tính một khoản chi lớn',
    'Phu Thê': 'khi hai người bất đồng',
  } as Record<string,string>)[x.palaceName];
  const a = context(p), b = context(link.other);
  if (!a || !b) return;
  const text = current.approach === link.cue.approach
    ? `Cả ${a} lẫn ${b}, bạn có thể đều muốn ${responses[current.approach]}.`
    : `Ví dụ, ${a}, bạn có thể muốn ${responses[current.approach]}. Nhưng ${b}, bạn lại có thể muốn ${responses[link.cue.approach]}.`;
  return { text, source: links.map(x => x.basis).join(' · '), basis: link.basis };
}
