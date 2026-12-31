export const SITE_ORIGIN = 'https://vanmenh-tuvi.vercel.app';
export const INDEXNOW_KEY = 'b7e4c9a2f1d84e6b9c3a5d0f2e8a1c4d';
export const OG_IMAGE_URL = `${SITE_ORIGIN}/brand/og-cover.png`;

/**
 * Prerendered SPA routes cloned from Vite's dist/index.html with route-specific
 * metadata, canonical URL, JSON-LD, and crawlable semantic content inside #root.
 */
export const PRERENDER_SPA_ROUTES = [
  {
    routePath: '/vi/east',
    outRelPath: 'vi/east/index.html',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'Lập Lá Số Tử Vi 12 Cung & Bát Tự Miễn Phí | VẬN MỆNH',
    ogTitle: 'Lập Lá Số Tử Vi 12 Cung & Bát Tự | VẬN MỆNH',
    description:
      'An sao & luận giải Tử Vi Nam Phái, Toàn Thư, Bắc Phái Phi Tinh & Bát Tự 6 chương có căn cứ cổ thư, xem hạn 1900–2100, Hợp Bàn, Trạch Nhật và Lục Hào miễn phí.',
    priority: '0.95',
    changefreq: 'weekly',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'VẬN MỆNH — Studio Tử Vi & Bát Tự',
      url: `${SITE_ORIGIN}/vi/east`,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      inLanguage: 'vi',
      image: OG_IMAGE_URL,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' },
    },
    noscriptHtml: `
      <main style="max-width:860px;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;line-height:1.7">
        <h1>Lập Lá Số Tử Vi 12 Cung &amp; Bát Tự Miễn Phí — VẬN MỆNH</h1>
        <p>Nền tảng an sao tất định chuẩn lịch thiên văn NASA JPL DE440s (1900–2100), tách riêng hoàn toàn 3 trường phái: Tử Vi Nam Phái Việt Nam, Tử Vi Đẩu Số Toàn Thư và Bắc Phái Phi Tinh Tứ Hóa.</p>
        <ul>
          <li>Luận giải 6 chương bám cổ thư minh bạch, không chấm điểm /100 máy móc — dùng 2 trục Thế Lực × Động Lực.</li>
          <li>Bảo toàn 3 trụ theo ngày khi chưa rõ giờ sinh và hỗ trợ khảo giờ sinh Bayesian.</li>
          <li>Xem hạn linh hoạt mọi năm (2026, 2027 Đinh Mùi và toàn dải 1900–2100), Hợp Bàn 4 chế độ, Kỳ Môn Độn Giáp, Lục Hào và Trạch Nhật.</li>
        </ul>
        <p><a href="/guides">Xem thư viện hướng dẫn học thuật Tử Vi &amp; Bát Tự</a> · <a href="/en/west">Western &amp; Vedic Astrology</a> · <a href="/agents">Remote MCP cho AI Agents</a></p>
      </main>`,
  },
  {
    routePath: '/en/west',
    outRelPath: 'en/west/index.html',
    lang: 'en',
    ogLocale: 'en_US',
    title: 'SOVANA · WEST — Free Western & Vedic Jyotish Astrology Studio',
    ogTitle: 'SOVANA · WEST — Celestial Astrolabe, Western & Vedic Astrology',
    description:
      'Free deterministic Western tropical/sidereal and Vedic Jyotish astrology studio powered by NASA JPL DE440s ephemeris: natal charts, transits, synastry, profections & Vimshottari Dasha.',
    priority: '0.95',
    changefreq: 'weekly',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'SOVANA WEST — Western & Vedic Jyotish Studio',
      url: `${SITE_ORIGIN}/en/west`,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      inLanguage: 'en',
      image: OG_IMAGE_URL,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    noscriptHtml: `
      <main style="max-width:860px;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;line-height:1.7">
        <h1>SOVANA WEST — Free Western &amp; Vedic (Jyotish) Astrology</h1>
        <p>Deterministic celestial calculations backed by NASA JPL DE440s (1900–2100): 19 celestial bodies, 9 house systems (Whole Sign, Placidus, Koch, Porphyry, Regiomontanus, Campanus, Equal, Vehlow, Alcabitius), Hellenistic essential dignities, 4 Lots, annual profections, transits, synastry, and sidereal Vedic Jyotish with Vimshottari Dasha.</p>
        <p><a href="/guides/mcp-astrology-server">Free 17-Tool Remote MCP Server for AI Agents</a> · <a href="/vi/east">Vietnamese Zi Wei Dou Shu &amp; BaZi Studio</a></p>
      </main>`,
  },
  {
    routePath: '/agents',
    outRelPath: 'agents/index.html',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'AI Agents & Remote MCP Server (17 Công Cụ Miễn Phí) | VẬN MỆNH',
    ogTitle: 'AI Agents & Remote MCP Server (2025-06-18) | VẬN MỆNH',
    description:
      'Kết nối Remote MCP Server miễn phí (/api/mcp, Streamable HTTP 2025-06-18) cho Claude, Cursor, VS Code, ChatGPT & Antigravity — 17 công cụ Tử Vi, Bát Tự, Chiêm tinh & Kỳ Môn tất định.',
    priority: '0.9',
    changefreq: 'weekly',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: 'AI Agents & Remote MCP Server (17 Deterministic Astrology Tools)',
      url: `${SITE_ORIGIN}/agents`,
      inLanguage: 'vi',
      image: OG_IMAGE_URL,
      author: { '@type': 'Person', name: 'Nguyễn Thanh Thế' },
      publisher: { '@type': 'Organization', name: 'Sovana Lab', url: SITE_ORIGIN },
    },
    noscriptHtml: `
      <main style="max-width:860px;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;line-height:1.7">
        <h1>VẬN MỆNH Remote MCP Server (17 Công Cụ Tất Định Miễn Phí)</h1>
        <p>Endpoint Streamable HTTP 2025-06-18 không cần cài đặt: <code>https://vanmenh-tuvi.vercel.app/api/mcp</code>. Tương thích Claude Code, Claude Desktop, Cursor, VS Code, ChatGPT Custom Connectors, Goose, Zed, Cline và Antigravity.</p>
        <p>Tài liệu máy đọc: <a href="/llms.txt">/llms.txt</a> · <a href="/llms-full.txt">/llms-full.txt</a> · <a href="/.well-known/mcp.json">/.well-known/mcp.json</a> · <a href="/openapi.json">/openapi.json</a></p>
      </main>`,
  },
];

/**
 * Static, zero-JS editorial SEO landing pages targeting high-intent Vietnamese & English queries.
 * Every page is self-contained HTML with valid Article + FAQPage + BreadcrumbList JSON-LD
 * and direct CTAs into the interactive web studios and Remote MCP endpoint.
 */
export const STATIC_SEO_GUIDES = [
  {
    slug: 'tu-vi-nam-phai',
    routePath: '/guides/tu-vi-nam-phai',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'Tử Vi Nam Phái Miễn Phí — An 105 Sao & Luận Giải 6 Chương Có Căn Cứ | VẬN MỆNH',
    description:
      'Lập lá số Tử Vi Nam Phái Việt Nam miễn phí 100%, chuẩn lịch thiên văn NASA JPL DE440s, tách biệt Nam Phái khỏi Toàn Thư & Bắc Phái, luận giải 6 chương minh bạch.',
    h1: 'Tử Vi Nam Phái Việt Nam — An Sao Chuẩn Xác & Luận Giải Có Căn Cứ Cổ Thư',
    lead:
      'Khác với nhiều công cụ trộn lẫn bảng Tứ Hóa và cách an sao giữa các trường phái, VẬN MỆNH tách riêng hệ Nam Phái Việt Nam với đầy đủ 105 chính/phụ tinh, 9 Lưu Niên tinh và bộ đối chiếu 6 chương bám sát Tử Vi Đẩu Số Tân Biên.',
    ctaHref: '/vi/east',
    ctaLabel: 'Lập lá số Tử Vi Nam Phái ngay',
    secondaryHref: '/vi/east?demo=1',
    secondaryLabel: 'Xem lá số mẫu trực quan',
    sections: [
      {
        heading: '1. Chuẩn hóa lịch âm Việt Nam (UTC+7) và lịch sử múi giờ trước 1975',
        body: 'Lá số Tử Vi sai lệch phổ biến nhất do dùng lịch âm Trung Quốc (UTC+8) thay vì lịch âm Việt Nam theo Quyết định 121-CP (UTC+7). Trên dải 1900–2100 có tới 2.874 ngày lệch giữa hai múi giờ, điển hình như Tết Mậu Thân 1968 hay năm Ất Sửu 1985 lệch trọn một tháng nhuận. VẬN MỆNH dùng bảng thiên văn NASA JPL DE440s tính chính xác điểm Sóc và Tiết Khí tới từng giây, đồng thời hỗ trợ phân vùng lịch sử Bắc/Nam vĩ tuyến 17 trước năm 1975 và tùy chọn Giờ Mặt Trời Thực (True Solar Time).',
      },
      {
        heading: '2. Định lượng cổ điển 2 trục (Thế Lực × Động Lực) thay vì chấm điểm /100',
        body: 'Thang điểm 75/100 hay 82/100 thường làm mất bản chất cát–hung song hành trong Tử Vi (ví dụ cung Mệnh có Chính Tinh Miếu Địa nhưng hội Sát Tinh đắc cách). VẬN MỆNH đánh giá mỗi cung theo hai trục độc lập: Thế Lực (miếu, vượng, đắc, bình, hãm và cách cục tam phương tứ chính) và Động Lực (kích phát từ Tứ Hóa, Lưu Niên, Tuần/Triệt), giúp người đọc hiểu rõ đâu là thế mạnh cốt lõi và đâu là áp lực cần quản trị.',
      },
      {
        heading: '3. Bảo toàn 3 trụ khi chưa rõ giờ sinh & trợ lý AI chống bịa sao',
        body: 'Nếu bạn không nhớ chính xác giờ sinh, hệ thống không ép đoán bừa 12 cung mà tự chuyển sang chế độ bảo toàn 3 trụ Năm–Tháng–Ngày (kèm bộ câu hỏi khảo giờ sinh theo xác suất Bayesian). Khi đặt câu hỏi với Trợ lý AI góc phải màn hình, AI chỉ đọc chứng cứ sao/cung đã an tất định, tuyệt đối không tự bịa sao hay trích dẫn ảo.',
      },
    ],
    faqs: [
      {
        q: 'Lập lá số Tử Vi Nam Phái trên VẬN MỆNH có mất phí hay cần tài khoản không?',
        a: 'Hoàn toàn miễn phí 100%, không quảng cáo và không yêu cầu đăng nhập. Dữ liệu ngày giờ sinh được lưu cục bộ trên trình duyệt của bạn.',
      },
      {
        q: 'Tử Vi Nam Phái khác gì với Tử Vi Đẩu Số Toàn Thư và Bắc Phái Phi Tinh?',
        a: 'Ba phái khác nhau ở bảng an Tứ Hóa (ví dụ năm Canh, năm Nhâm, năm Quý), một số vị trí phụ tinh và phương pháp luận (tam phương tứ chính kết hợp phụ tinh ở Nam Phái so với phi hóa tứ tượng ở Bắc Phái). VẬN MỆNH tách độc lập 3 chế độ để không trộn lẫn.',
      },
      {
        q: 'Tôi có thể xem hạn các năm 2026, 2027 và tương lai trên cùng lá số không?',
        a: 'Có. Bạn có thể chuyển bất kỳ năm xem hạn nào trong dải 1900–2100 để tính lại ngay Lưu Thái Tuế, Tiểu Hạn, Lưu Tứ Hóa và 12 Lưu Nguyệt.',
      },
    ],
  },
  {
    slug: 'tu-vi-bac-phai-phi-tinh',
    routePath: '/guides/tu-vi-bac-phai-phi-tinh',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'Tử Vi Bắc Phái Phi Tinh Tứ Hóa — Tự Hóa, Phi Cung & Lưu Niên | VẬN MỆNH',
    description:
      'Lập lá số Tử Vi Bắc Phái Phi Tinh miễn phí: tách biệt hoàn toàn 104 sao, Tứ Hóa gốc, Tự Hóa ly tâm/hướng tâm và đường bay Phi Tinh giữa 12 cung.',
    h1: 'Tử Vi Bắc Phái Phi Tinh Tứ Hóa — Mạch Phi Cung Minh Bạch & Tất Định',
    lead:
      'Chế độ Bắc Phái Phi Tinh trên VẬN MỆNH giữ nguyên kỷ luật học thuật của phái Phi Tinh Đài Loan: lọc nhiễu tạp tinh, lấy Can Cung kích phát Tứ Hóa (Lộc – Quyền – Khoa – Kỵ), đối chiếu Sinh Niên Tứ Hóa với Tự Hóa và Lưu Niên.',
    ctaHref: '/vi/east',
    ctaLabel: 'Mở lá số Bắc Phái Phi Tinh',
    secondaryHref: '/guides/tu-vi-nam-phai',
    secondaryLabel: 'So sánh với Tử Vi Nam Phái',
    sections: [
      {
        heading: '1. Cô lập hoàn toàn bảng Tứ Hóa Bắc Phái',
        body: 'Trong Bắc Phái Phi Tinh, một sai lệch nhỏ ở Can Canh hay Can Nhâm sẽ làm đảo ngược toàn bộ đường bay Hóa Kỵ và Hóa Lộc. VẬN MỆNH cô lập hoàn toàn cấu hình sao và bảng Tứ Hóa của Bắc Phái khỏi Nam Phái để bảo đảm 100% tính nhất quán từ bản đồ 12 cung đến phần luận giải 6 chương và MCP API.',
      },
      {
        heading: '2. Theo dõi Phi Hóa xuất cung, nhập cung và Tự Hóa trên 12 cung',
        body: 'Từ Can của từng cung chức năng (Mệnh, Tài Bạch, Quan Lộc, Phu Thê, Điền Trạch…), hệ thống tính toán tự động 4 đường phi Lộc–Quyền–Khoa–Kỵ, phân biệt rõ Tự Hóa ly tâm (thoát lực) và Tự Hóa hướng tâm (tụ lực/đối cung kéo về), hỗ trợ cả chế độ Hợp Bàn 2 lá số đối chiếu 8 luồng phi hóa chéo.',
      },
      {
        heading: '3. Kết hợp Đại Hạn và Lưu Niên đa năm (1900–2100)',
        body: 'Mỗi khi đổi năm xem hạn (2026 Bính Ngọ, 2027 Đinh Mùi, 2028 Mậu Thân…), toàn bộ tầng Tứ Hóa Lưu Niên và điểm kích hoạt ứng kỳ theo 12 Lưu Nguyệt được tính lại tức thì mà không bị khóa cứng vào một năm cố định.',
      },
    ],
    faqs: [
      {
        q: 'Làm sao bật chế độ Bắc Phái Phi Tinh trên VẬN MỆNH?',
        a: 'Trong trang /vi/east, tại phần chọn Trường Phái bạn chỉ cần chuyển sang Bắc Phái Phi Tinh. Toàn bộ 12 cung, Tứ Hóa và bài luận sẽ tự tính lại ngay.',
      },
      {
        q: 'Bắc Phái trên VẬN MỆNH có hỗ trợ Hợp Bàn 2 người không?',
        a: 'Có. Công cụ Hợp Bàn hỗ trợ 4 chế độ (Hôn Nhân, Hợp Tác, Cha Mẹ – Con Cái, Bạn Bè – Đồng Nghiệp) và tính 8 đường Phi Hóa chéo giữa hai lá số.',
      },
    ],
  },
  {
    slug: 'tu-vi-dau-so-toan-thu',
    routePath: '/guides/tu-vi-dau-so-toan-thu',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'Tử Vi Đẩu Số Toàn Thư Cổ Điển — Đối Chiếu Cách Cục & 105 Sao | VẬN MỆNH',
    description:
      'Tra cứu và an lá số theo hệ Tử Vi Đẩu Số Toàn Thư (Minh triều): 105 sao, cách cục cổ điển, trích dẫn minh bạch và kiểm chứng thực nghiệm không bịa sao.',
    h1: 'Tử Vi Đẩu Số Toàn Thư — Hệ An Sao Cổ Điển & Kiểm Chứng Thực Nghiệm',
    lead:
      'Dành cho người nghiên cứu cổ thư muốn đối chiếu nguyên bản Tử Vi Đẩu Số Toàn Thư (La Hồng Tiên) bên cạnh Nam Phái hiện đại. Mọi cách cục đều được kiểm chứng xác suất trên 100.000 lá số thực nghiệm.',
    ctaHref: '/vi/east',
    ctaLabel: 'An lá số theo Toàn Thư',
    secondaryHref: '/vi/east?demo=1',
    secondaryLabel: 'Thử ngay với lá số mẫu',
    sections: [
      {
        heading: '1. Nguyên tắc đối chiếu cổ thư minh bạch, tách bạch diễn giải hiện đại',
        body: 'Mỗi nhận định trong báo cáo 6 chương đều tách rõ phần cấu trúc sao thực có trên lá số với phần liên hệ đời sống hiện đại (nghề nghiệp, quản trị tài chính, giao tiếp). Hệ thống tuyệt đối không gán ghép tên cách cục khi thiếu điều kiện hội sao bắt buộc.',
      },
      {
        heading: '2. Kiểm chứng toán học trên 100.000 lá số ngẫu nhiên',
        body: 'Quá trình kiểm toán bộ engine chỉ ra 5 cách cục cổ truyền bất khả thi về mặt toán học an sao (0 lần xuất hiện trên 100.000 lá số). Nhờ đó, bộ luận giải loại bỏ hoàn toàn các suy diễn mâu thuẫn lịch pháp và giữ độ nhất quán tuyệt đối giữa lõi Rust/WASM, TypeScript và Python.',
      },
    ],
    faqs: [
      {
        q: 'Tôi có thể chuyển đổi qua lại giữa Toàn Thư, Nam Phái và Bắc Phái trên cùng một ngày sinh không?',
        a: 'Có. Chỉ cần 1 cú click đổi trường phái trên thanh công cụ studio /vi/east mà không cần nhập lại thông tin ngày sinh.',
      },
    ],
  },
  {
    slug: 'bat-tu-tu-tru',
    routePath: '/guides/bat-tu-tu-tru',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'Lập Lá Số Bát Tự Tứ Trụ & Lục Hào Miễn Phí — Tiết Khí Chuẩn Giây | VẬN MỆNH',
    description:
      'Tính Bát Tự Tứ Trụ (Thập Thần, Điều Hậu, Dụng Thần, 10 Đại Vận, Lưu Niên) chuẩn Tiết Khí thiên văn NASA JPL DE440s, kèm Gieo Quẻ Lục Hào và Trạch Nhật.',
    h1: 'Bát Tự Tứ Trụ & Lục Hào — Chuẩn Tiết Khí Thiên Văn Tới Từng Giây',
    lead:
      'Bát Tự phụ thuộc sống còn vào thời điểm giao Tiết Khí (như Lập Xuân, Kinh Trập, Thanh Minh). VẬN MỆNH dùng kinh độ Mặt Trời chuẩn NASA JPL DE440s để định trụ Tháng, tính 10 Đại Vận, Điều Hậu theo Cùng Thông Bảo Giám và đối chiếu độc lập với Tử Vi.',
    ctaHref: '/vi/east?tab=bazi-liuyao',
    ctaLabel: 'Mở Bát Tự & Lục Hào ngay',
    secondaryHref: '/vi/east',
    secondaryLabel: 'Xem kèm Tử Vi 12 cung',
    sections: [
      {
        heading: '1. Chính xác tuyệt đối quanh thời điểm giao Lập Xuân và giờ Tý',
        body: 'Nhiều web tự tính sai trụ Năm và trụ Tháng với người sinh sát ngày Lập Xuân (3–5/2 dương lịch) hoặc sinh vào khung giờ Tý (23:00–01:00). VẬN MỆNH tính chính xác tọa độ hoàng kinh Mặt Trời theo giờ sinh địa phương và cho phép kiểm soát rõ quy ước Tý sớm/Tý muộn (next-day / same-day).',
      },
      {
        heading: '2. Phân tích Dụng Thần, Hỷ Thần, Điều Hậu và Hình – Xung – Hợp – Hại',
        body: 'Hệ thống tính đầy đủ Thập Thần, Tàng Can, Vòng Trường Sinh, Thiên Can ngũ hợp, Địa Chi lục hợp – tam hợp – lục xung – tương hình – tương hại, kết hợp tổng hợp Dụng Thần và liên kết thẳng sang công cụ Chọn Ngày Tốt (Trạch Nhật) cá nhân hóa theo lá số của bạn.',
      },
      {
        heading: '3. Gieo Quẻ Chu Dịch Lục Hào (Tăng San Bốc Dịch) & Kỳ Môn Độn Giáp',
        body: 'Ngoài Tứ Trụ, khu vực Công Cụ tích hợp sẵn Gieo Quẻ Lục Hào đầy đủ 64 quẻ, 384 hào từ, Lục Thân, Lục Thú, Tuần Không, Nguyệt Kiến, Nhật Thần, Tam Hợp cục và dự phóng Ứng Kỳ, cùng bàn Kỳ Môn Độn Giáp Trích Bổ 11 chủ đề.',
      },
    ],
    faqs: [
      {
        q: 'Không biết giờ sinh có xem được Bát Tự trên VẬN MỆNH không?',
        a: 'Được. Chế độ chưa rõ giờ sinh bảo toàn chính xác 3 trụ Năm – Tháng – Ngày (6 chữ) và ghi rõ giới hạn không suy diễn trụ Giờ.',
      },
      {
        q: 'Dụng Thần Bát Tự có dùng để chọn ngày tốt (Trạch Nhật) không?',
        a: 'Có. Công cụ Trạch Nhật kết hợp 12 Trực, 28 Tú, Hoàng/Hắc Đạo và đối chiếu trực tiếp ngày xung khắc / tương hợp với trụ ngày của mệnh chủ.',
      },
    ],
  },
  {
    slug: 'xem-han-tu-vi-2027',
    routePath: '/guides/xem-han-tu-vi-2027',
    lang: 'vi',
    ogLocale: 'vi_VN',
    title: 'Xem Hạn Tử Vi 2027 Đinh Mùi & Lưu Niên 1900–2100 Miễn Phí | VẬN MỆNH',
    description:
      'Xem vận hạn năm 2027 (Đinh Mùi) và mọi năm 1900–2100 trên lá số Tử Vi & Bát Tự: Lưu Thái Tuế, Tiểu Hạn, Lưu Tứ Hóa (Âm–Đồng–Cơ–Cự), 12 Lưu Nguyệt và AI hỏi đáp theo năm.',
    h1: 'Xem Hạn Tử Vi 2027 (Đinh Mùi) & Luận Vận Hạn Linh Hoạt Mọi Năm 1900–2100',
    lead:
      'VẬN MỆNH không phải trang xem hạn cố định một năm duy nhất. Khi bạn chuyển sang năm 2027 (Đinh Mùi), 2028 (Mậu Thân) hay bất kỳ mốc nào trong thế kỷ 20–21, toàn bộ Đại Vận, Tiểu Hạn, Lưu Thái Tuế, Lưu Tứ Hóa và 12 Lưu Nguyệt đều được tính lại từ đầu.',
    ctaHref: '/vi/east',
    ctaLabel: 'Xem hạn năm 2027 trên lá số của bạn',
    secondaryHref: '/vi/east?demo=1',
    secondaryLabel: 'Xem thử vận hạn trên lá số mẫu',
    sections: [
      {
        heading: '1. Điểm khác biệt của Lưu Niên 2027 Đinh Mùi so với 2026 Bính Ngọ',
        body: 'Bước sang năm 2027 (Can Đinh, Chi Mùi), Lưu Thái Tuế dịch chuyển sang cung Mùi, Lưu Lộc Tồn an tại cung Ngọ (cùng bộ Lưu Kình Dương – Lưu Đà La xoay theo), và Lưu Tứ Hóa đổi sang nhóm Can Đinh (Thái Âm Hóa Lộc, Thiên Đồng Hóa Quyền, Thiên Cơ Hóa Khoa, Cự Môn Hóa Kỵ theo hệ Nam Phái/Toàn Thư). Vì vậy trọng tâm tài lộc, công việc và các tháng nhạy cảm thay đổi hoàn toàn so với năm Bính Ngọ 2026.',
      },
      {
        heading: '2. Đọc vận hạn theo tầng: Nguyên Cục → Đại Vận 10 Năm → Lưu Niên → 12 Lưu Nguyệt',
        body: 'Một năm tốt hay thử thách chỉ có ý nghĩa khi đặt trong khung Đại Vận 10 năm và bản mệnh gốc. Báo cáo của VẬN MỆNH luôn tách rõ nền tảng Đại Vận, điểm kích hoạt của năm xem hạn và diễn biến từng tháng âm lịch (12 Lưu Nguyệt) để bạn chủ động kế hoạch học tập, chuyển việc hay tài chính.',
      },
      {
        heading: '3. Hỏi đáp trực tiếp với Trợ lý AI đồng bộ đúng năm hạn đang xem',
        body: 'Trong nút AI Chat góc dưới bên phải, nếu bạn đang mở lá số năm 2026 mà hỏi chuyện năm 2027, hệ thống tự động nhận diện năm bạn hỏi và cảnh báo chuyển năm xem hạn để dữ liệu Lưu Niên – 12 Lưu Nguyệt đưa vào AI khớp tuyệt đối 100%.',
      },
    ],
    faqs: [
      {
        q: 'Sang năm 2027 hoặc 2028 cách luận giải trên web có tự động đổi theo năm mới không?',
        a: 'Có. Hệ thống tự động lấy năm hiện tại theo múi giờ Việt Nam (UTC+7) và cho phép chọn bất kỳ năm xem hạn nào từ 1900 đến 2100 để tính lại toàn bộ hệ sao Lưu và 12 Lưu Nguyệt.',
      },
      {
        q: 'Tôi có thể quét nhanh vận hạn nhiều năm liên tiếp (ví dụ 2026–2035) không?',
        a: 'Trên web bạn có thể đổi năm tức thì; với AI Agent dùng Remote MCP (/api/mcp), công cụ sweep_years hỗ trợ quét liên tiếp tới 12 năm trong một lần gọi.',
      },
    ],
  },
  {
    slug: 'mcp-astrology-server',
    routePath: '/guides/mcp-astrology-server',
    lang: 'en',
    ogLocale: 'en_US',
    title: 'Free Remote MCP Server for Astrology, Zi Wei Dou Shu & BaZi (17 Tools) | VẬN MỆNH',
    description:
      'Zero-auth Streamable HTTP Remote MCP server (protocol 2025-06-18) backed by NASA JPL DE440s: 17 deterministic tools for Zi Wei Dou Shu, BaZi, Western & Vedic Jyotish, I Ching, Qi Men, and electional astrology.',
    h1: 'Free 17-Tool Remote MCP Server for Deterministic Astrology & Zi Wei Dou Shu',
    lead:
      'Large Language Models reliably hallucinate lunar calendars, planetary longitudes, house cusps, and 100+ Zi Wei star placements. Connect Claude, Cursor, VS Code, ChatGPT, or Antigravity directly to https://vanmenh-tuvi.vercel.app/api/mcp for zero-hallucination, SHA-256 verifiable calculations.',
    ctaHref: '/agents',
    ctaLabel: 'Open Interactive MCP Setup Guide',
    secondaryHref: '/en/west',
    secondaryLabel: 'Try Western & Vedic Web Studio',
    sections: [
      {
        heading: '1. Zero-Install Streamable HTTP Endpoint (MCP 2025-06-18)',
        body: 'Endpoint: https://vanmenh-tuvi.vercel.app/api/mcp. Stateless, zero-auth required (20 req/min anonymous, 120 req/min with optional API key), read-only & idempotent tool annotations, and zero PII retention. Machine discovery manifests live at /.well-known/mcp.json, /openapi.json, /llms.txt, and /llms-full.txt.',
      },
      {
        heading: '2. Complete 17-Tool Deterministic Surface',
        body: 'Includes 6 Zi Wei Dou Shu & BaZi tools (cast_ziwei_bazi_chart across 3 isolated schools, inspect_ziwei_detail, get_grounded_reading, stateless Bayesian rectify_birth_hour, 12-year sweep_years, ask_ziwei_master), 6 Synastry/I Ching/Qi Men/Calendar tools (4-mode analyze_hop_ban_synastry, cast_liuyao_iching, 11-intent cast_qimen_chart, resolve_vietnam_location, convert_vietnam_calendar, find_auspicious_dates), and 5 Western/Vedic tools (cast_western_natal, compute_transits, compute_synastry, compute_profections, cast_vedic_chart).',
      },
      {
        heading: '3. Offline Open-Source Stdio Alternative',
        body: 'Need unlimited offline throughput or native Rust/Python/TypeScript embedding? Run npx -y sovana-mcp from the Apache-2.0 open-source kernel repository at github.com/sovana-lab/sovana.',
      },
    ],
    faqs: [
      {
        q: 'Does the Remote MCP server require an API key or account?',
        a: 'No. Anonymous clients get 20 requests/minute out of the box over standard MCP Streamable HTTP (2025-06-18), with zero birth-data storage on the server.',
      },
      {
        q: 'Which ephemeris backs the Western, Vedic, and lunar calculations?',
        a: 'All 1900–2100 planetary longitudes, lunar phases, solar terms, and house cusps are computed deterministically from NASA JPL DE440s tables with sub-arcsecond precision.',
      },
    ],
  },
];
