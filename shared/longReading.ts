/**
 * Long-form reading expander ("Bản luận giải dài") for the 6-chapter Expert Handbook.
 *
 * Deterministic, zero-PII, no network: it expands the facts already computed in
 * each ExpertChapter (bottom line, paragraphs, highlights, do/don't lists,
 * matched patterns + classical citations) into flowing Vietnamese prose so the
 * handbook reads like a full chapter instead of bullet fragments.
 *
 * It never introduces new chart claims: everything chart-specific comes from the
 * chapter itself; the extra sentences only (a) restate/connect, (b) explain what
 * the named palace / pattern means in classical terms, (c) give practice advice
 * and a self-check question. Each chapter lands around 450-700 words.
 */

interface ChapterLens {
  /** Opens the long form, right after the bottom line. */
  frame: string;
  /** Prefix used before each original paragraph so they read as prose. */
  bridges: string[];
  /** Explains the classical frame of the chapter (no chart-specific claims). */
  context: string;
  /** Closes the chapter with a self-check prompt and the method caveat. */
  close: string;
}

export interface LongFormChapterSource {
  id: 'ban-menh' | 'su-nghiep' | 'tai-san' | 'tinh-duyen' | 'suc-khoe' | 'van-han';
  titleVi: string;
  layer1Practical: {
    bottomLineVi: string;
    paragraphsVi: string[];
    highlightsVi: string[];
    doListVi: string[];
    dontListVi: string[];
  };
  layer2Evidence: {
    matchedPatterns: Array<{ nameVi: string }>;
    classicalCitations: Array<{ sourceVi: string; quoteVi?: string }>;
  };
}

const LENSES: Record<LongFormChapterSource['id'], ChapterLens> = {
  'ban-menh': {
    frame:
      'Chương này nói về cấu trúc tính cách của bạn: cách bạn ra quyết định khi bình thường, khi bị đặt vào áp lực, và nơi bạn thường thể hiện con người mình qua hành động thực tế.',
    bridges: ['Trước hết,', 'Nhìn kỹ hơn,', 'Ở một lớp sâu hơn,', 'Trong đời sống hằng ngày,', 'Khi đặt ngược lại câu hỏi,'],
    context:
      'Theo cách đọc cổ điển, Mệnh là “gốc”, cho biết xu hướng bẩm sinh và cách bạn nhìn mình; Thân là “ngọn”, cho biết nơi tính cách chuyển thành việc làm, con đường bạn đi theo khi trưởng thành; Phúc Đức là “nền”, là phần nội tâm và nguồn năng lượng giúp bạn giữ được lâu dài sau đỉnh và đáy của vận hạn. Ba cung này ấn định nhau, nên một luận giải chắc chắn luôn đọc chúng cùng nhau chứ không đọc rời.'
      + ' Khi hai tín hiệu thuận nhau, bạn thấy mình “được là chính mình”; khi chúng xiên nhau, bạn sẽ thấy một vùng cần chủ động rèn mới cân lại được.',
    close:
      'Hãy tự đối chiếu: lấy ba quyết định lớn gần nhất, viết ra bạn phản ứng thế nào và cách bạn nói về nó. Nếu kết quả khớp với mô tả trên, bạn đã hiểu đúng phần gốc; ở chương sau ta chuyển sang việc thể hiện nó trong công danh. Đây là mô tả xu hướng, không phải định mệnh: hoàn cảnh và lựa chọn mới là phần quyết định.',
  },
  'su-nghiep': {
    frame:
      'Chương này đọc con đường sự nghiệp: bạn hợp với kiểu việc nào, kiểu môi trường nào, và vào giai đoạn nào thì nên tiến hay nên giữ.',
    bridges: ['Về mặt vai trò,', 'Xét theo cách bạn tạo giá trị,', 'Ở góc độ môi trường làm việc,', 'Nhìn về nhịp thời vụ,', 'Nếu phải chọn một hướng chắc nhất,'],
    context:
      'Trong Tử Vi, Quan Lộc là “trục công việc”, Thiên Di là nơi bạn phát huy ở ngoài xã hội, Phúc Đức là nền sức bền và Tài Bạch là tiền công của công việc. Vì vậy một quyết định nghề nghiệp đúng là quyết định có cả bốn điều kiện: đủ thế mạnh, đủ chỗ cho bạn hành động rộng, đủ bền để làm năm này sang năm khác, và đủ giá trị để đổi thành thu nhập.',
    close:
      'Việc nên làm: chọn các vai trò dùng được thế mạnh cốt lõi, rồi đánh giá cơ hội bằng bốn điều kiện trên thay vì bằng cảm giác thích. Việc nên tránh: đổi hướng chỉ vì một biến cố ngắn hàng hoặc vì người khác làm tốt. Kết quả luận giải là xác suất xu hướng, không phải bản án: bạn là người quyết cuối cùng.',
  },
  'tai-san': {
    frame:
      'Chương này đọc tiền bạc và tài sản: cách bạn kiếm, cách bạn giữ, và kiểu chi tiêu nào làm mắt nguồn tích lũy của mình.',
    bridges: ['Về trục tiền vào,', 'Về khả năng giữ,', 'Điểm cần lưu ý là', 'Khi thu nhập thay đổi,', 'Về tài sản dài hạn,'],
    context:
      'Cổ điển đọc Tài Bạch là dòng tiền, Điền Trạch là nơi tiền đọng lại, Phúc Đức là khả năng giữ và hưởng. Người có trục Tài mạnh nhưng Điền yếu thì kiếm được mà khó giữ; người Điền mạnh nhưng Tài yếu thì giữ được mà chậm lớn. Vì vậy cả hai phần “kiếm” và “giữ” đều có chương riêng cần xem.',
    close:
      'Hãy kiểm chứng bằng con số: ghi lại tỷ lệ tiền còn lại sau mỗi tháng của bạn ba tháng liền, so với lời luận ở trên. Nếu khớp, bạn biết mình cần sửa dòng nào; nếu lệch, đừng ép bản thân vào bức tranh, dữ liệu thật luôn đúng hơn. Đây là mô tả xu hướng, không phải lời khuyên đầu tư.',
  },
  'tinh-duyen': {
    frame:
      'Chương này đọc quan hệ tình cảm và gia đình: kiểu người bạn bị hút, kiểu va chạm hay lặp lại, và điều bạn có thể chủ động để mối quan hệ bền hơn.',
    bridges: ['Về mẫu người bạn bị thu hút,', 'Về điều bạn mang vào quan hệ,', 'Khi xảy ra bất đồng,', 'Về gia đình và con cái,', 'Nhìn về dài hạn,'],
    context:
      'Cổ điển đọc Phu Thê cho cách bạn gắn bó với một người đi cùng, Tử Tức cho quan hệ với con cái và lớp kế tiếp, Thiên Di cho cách bạn quen được nhiều người ngoài xã hội. Không có cung nào quyết định “định mệnh hôn nhân”: cả ba cung này đều đổi được khi bạn thay đổi cách chọn và cách giữ người.',
    close:
      'Việc nên làm: nhìn lại một va chạm lặp lại và hỏi mình đang tạo lại nó ở bước nào. Việc nên tránh: đọc cung một lần rồi kết luận về cả đời. Luận giải chỉ là mẫu hình lặp lại, không phải lời tiên tri.',
  },
  'suc-khoe': {
    frame:
      'Chương này đọc sức khỏe theo nghĩa cân bằng và nếp sống: nơi năng lượng của bạn bị hao trước tiên, và kiểu nghỉ nào giúp hồi lại.',
    bridges: ['Về tổng thể,', 'Về nhịp sinh hoạt,', 'Điểm hao trước tiên là', 'Để tái tạo năng lượng,', 'Khi áp lực tăng,'],
    context:
      'Cổ điển đọc Tật Ách là chỗ dễ hao năng lượng, Thiên Di là nhịp sinh hoạt bên ngoài, và Tứ Trụ Bát Tự cho biết hành nào đang thiếu hoặc thừa. Sức khỏe trong mã truyền thống không phải là chẩn đoán bệnh: nó là mô tả nhịp và chất tương đối của năng lượng để bạn điều chỉnh trước khi thành vấn đề.',
    close:
      'Việc nên làm: quan sát ba ngày và ghi lại khi nào bạn thấy hồi sức nhất, khi nào hụt nhất; đối chiếu nhịp sống. Dấu hiệu bất thường về sức khỏe nên đi khám bác sĩ, không dựa vào luận giải. Phần này là tham khảo tự quan sát, không phải chẩn đoán y khoa.',
  },
  'van-han': {
    frame:
      'Chương này đọc vận theo thời gian: 10 Đại Vận (10 năm một đoạn) và năm hiện tại, để bạn biết giai đoạn nào nên tiến, nên tich lũy hay nên giữ.',
    bridges: ['Về đại vận hiện tại,', 'Về năm đang xem,', 'Về nhịp theo tháng,', 'Về tầm chiến lược,', 'Nếu phải rút ra một lời khuyên bạn lưu lại,'],
    context:
      'Cổ điển đọc Đại Vận chủ 10 năm, Lưu Niên chủ một năm, Lưu Nguyệt chủ từng tháng, chạy theo tam hợp và xét cùng bốn hóa Lộc/Quyền/Khoa/Kỵ. Vận tốt không có nghĩa là tự nhiên xảy ra; nó là lúc nỗ lực được khuếch đại. Vận khó không có nghĩa là thua; nó là lúc mỗi bước đi cần tính lại kỹ.',
    close:
      'Việc nên làm: chọn lấy một quyết định lớn cho 12 tháng tới và đặt mốc kiểm chứng mỗi quý. Việc nên tránh: đổi hướng vì một biến cố đơn lẻ của tháng. Đây là bản đồ thời vụ để thao lược, không phải bảng điểm ra kết quả.',
  },
};

function stripTrailingDot(s: string): string {
  return s.trim().replace(/[.。!！]+$/u, '');
}

function lowerFirst(s: string): string {
  if (!s) return s;
  // Only lower-case the first character when it starts with a plain uppercase letter,
  // so proper nouns / palace names after the bridge stay readable.
  return s;
}

function asSentence(s: string): string {
  const t = s.trim();
  if (!t) return '';
  return /[.!?…]$/u.test(t) ? t : `${t}.`;
}

/**
 * Expand one chapter into long-form paragraphs. Pure: only reads `chapter`.
 */
export function expandChapterToLongForm(chapter: LongFormChapterSource): string[] {
  const lens = LENSES[chapter.id];
  const out: string[] = [];
  const { bottomLineVi, paragraphsVi, highlightsVi, doListVi, dontListVi } = chapter.layer1Practical;

  if (bottomLineVi?.trim()) {
    out.push(
      asSentence(`${chapter.titleVi}. ${stripTrailingDot(bottomLineVi)}.`) +
        ' ' +
        lens.frame,
    );
  } else {
    out.push(`${chapter.titleVi}. ${lens.frame}`);
  }

  paragraphsVi.forEach((p, i) => {
    const lead = lens.bridges[i % lens.bridges.length];
    const body = asSentence(lowerFirst(p.trim()));
    if (!body) return;
    out.push(`${lead} ${body}`);
  });

  if (highlightsVi.length > 0) {
    out.push(
      `Những dấu mốc cần nhớ trong chương này: ${highlightsVi.map((h) => stripTrailingDot(h)).join('; ')}. ` +
        'Đây là những điểm tựa cốt lõi: mỗi lần thấy mình đi lệch, hãy quay lại nhật ký, hỏi xem mình có đang giữ đúng các điểm tựa này hay không.',
    );
  }

  if (doListVi.length > 0 || dontListVi.length > 0) {
    const parts: string[] = [];
    if (doListVi.length > 0) {
      parts.push(`Nên làm: ${doListVi.map((x) => stripTrailingDot(x)).join(' · ')}.`);
    }
    if (dontListVi.length > 0) {
      parts.push(`Nên tránh: ${dontListVi.map((x) => stripTrailingDot(x)).join(' · ')}.`);
    }
    parts.push('Danh sách này cố tình ngắn để bạn nhớ được; hãy chọn một việc làm ngay trong tuần này và ghi lại kết quả để tự kiểm chứng.');
    out.push(parts.join(' '));
  }

  out.push(lens.context);

  const patternNames = chapter.layer2Evidence.matchedPatterns
    .map((m) => stripTrailingDot(m.nameVi))
    .filter(Boolean);
  const citations = chapter.layer2Evidence.classicalCitations;
  if (patternNames.length > 0 || citations.length > 0) {
    const cite = citations
      .slice(0, 2)
      .map((c) => (c.quoteVi ? `“${stripTrailingDot(c.quoteVi)}”` : c.sourceVi))
      .filter(Boolean);
    const lead = patternNames.length > 0
      ? `Căn cứ trong chương: ${patternNames.slice(0, 4).join(', ')}.`
      : 'Căn cứ trong chương: các cung trọng tâm đã liệt kê ở phần nguồn cổ thư.';
    out.push(`${lead}${cite.length > 0 ? ` Nguyên văn tham chiếu: ${cite.join('; ')}.` : ''}`);
  }

  out.push(lens.close);
  return out;
}

