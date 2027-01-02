import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, ExternalLink, Globe, Terminal } from 'lucide-react';
import { copyTextWithFallback } from '../lib/clipboard';
import { cn } from '../lib/cn';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';

interface AgentsGuidePageProps {
  onBack: () => void;
}

type RemoteClientId =
  | 'claude'
  | 'cursor'
  | 'vscode'
  | 'chatgpt'
  | 'goose'
  | 'zed'
  | 'cline'
  | 'roo-code';
type LocalClientId =
  | 'claude'
  | 'cursor'
  | 'windsurf'
  | 'vscode'
  | 'antigravity'
  | 'goose'
  | 'zed'
  | 'cline'
  | 'roo-code';

interface ClientConfigSpec<TId extends string> {
  id: TId;
  label: string;
  filePath: string;
  note: string;
  snippet: string;
  formatLabel?: 'JSON' | 'YAML';
}

const REMOTE_MCP_URL = 'https://vanmenh-tuvi.vercel.app/api/mcp';

const REMOTE_MCP_CLIENTS: readonly ClientConfigSpec<RemoteClientId>[] = [
  {
    id: 'claude',
    label: 'Claude (Web / Code)',
    filePath: 'claude.ai/settings/connectors hoặc .mcp.json',
    note: 'Trên Claude Web: dán URL vào Custom Connector (Auth: None). Với Claude Code CLI, dán cấu hình dưới đây hoặc chạy: claude mcp add --transport http sovana https://vanmenh-tuvi.vercel.app/api/mcp',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            type: 'http',
            url: REMOTE_MCP_URL,
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'cursor',
    label: 'Cursor',
    filePath: '.cursor/mcp.json',
    note: 'Đặt tại workspace hoặc ~/.cursor/mcp.json để Cursor Agent kết nối trực tiếp Remote MCP chuẩn Streamable HTTP 2025-06-18 (17 công cụ, 2 tài nguyên trích đoạn, 6 prompt).',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            url: REMOTE_MCP_URL,
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'vscode',
    label: 'VS Code',
    filePath: '.vscode/mcp.json',
    note: 'Hỗ trợ VS Code Copilot Agent Mode qua Streamable HTTP 2025-06-18 mà không cần cài Node.js cục bộ.',
    snippet: JSON.stringify(
      {
        servers: {
          sovana: {
            type: 'http',
            url: REMOTE_MCP_URL,
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT Connectors',
    filePath: 'ChatGPT Settings → Apps & Connectors → Custom MCP',
    note: 'Chọn Settings → Apps & Connectors → Create custom MCP server → dán Server URL, chọn Authentication: No authentication → Create (dành cho tài khoản ChatGPT Business, Enterprise hoặc Edu được bật quyền Custom Connectors trong workspace).',
    snippet: JSON.stringify(
      {
        name: 'sovana-vanmenh-mcp',
        url: REMOTE_MCP_URL,
        transport: 'streamable-http',
        protocolVersion: '2025-06-18',
        authentication: 'none',
      },
      null,
      2,
    ),
  },
  {
    id: 'goose',
    label: 'Goose',
    filePath: '~/.config/goose/config.yaml',
    formatLabel: 'YAML',
    note: 'Dán vào config.yaml của Block Goose (Windows: %APPDATA%\\Block\\goose\\config\\config.yaml) hoặc chạy goose configure → Add Extension → Remote Extension (Streamable HTTP).',
    snippet: [
      'extensions:',
      '  sovana:',
      '    name: sovana',
      '    type: streamable_http',
      '    enabled: true',
      `    uri: ${REMOTE_MCP_URL}`,
      '    timeout: 300',
    ].join('\n'),
  },
  {
    id: 'zed',
    label: 'Zed',
    filePath: '~/.config/zed/settings.json',
    note: 'Mở Command Palette → zed: open settings file rồi thêm khối context_servers. Zed tự tải lại và hiển thị 17 công cụ trong Agent Panel.',
    snippet: JSON.stringify(
      {
        context_servers: {
          sovana: {
            url: REMOTE_MCP_URL,
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'cline',
    label: 'Cline',
    filePath: '~/.cline/data/settings/cline_mcp_settings.json',
    note: 'Trong bảng Cline → MCP Servers → Configure MCP Servers, giữ rõ "type": "streamableHttp" để kết nối đúng chuẩn Streamable HTTP 2025-06-18 thay vì SSE cũ.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            type: 'streamableHttp',
            url: REMOTE_MCP_URL,
            disabled: false,
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'roo-code',
    label: 'Roo Code',
    filePath: '.roo/mcp.json hoặc mcp_settings.json',
    note: 'Đặt ở cấp dự án (.roo/mcp.json) hoặc cấu hình toàn cục Roo Code với "type": "streamable-http" để dùng trực tiếp 17 công cụ không cần Node.js.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            type: 'streamable-http',
            url: REMOTE_MCP_URL,
          },
        },
      },
      null,
      2,
    ),
  },
];

const LOCAL_MCP_CLIENTS: readonly ClientConfigSpec<LocalClientId>[] = [
  {
    id: 'claude',
    label: 'Claude Desktop',
    filePath: 'claude_desktop_config.json',
    note: 'Chạy offline không giới hạn tốc độ. Dán vào mục mcpServers trong Claude Desktop rồi khởi động lại.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'cursor',
    label: 'Cursor (Local)',
    filePath: '.cursor/mcp.json',
    note: 'Chạy sovana-mcp cục bộ cho tác vụ hàng loạt, so sánh đa phái (both/all) và bộ nhớ hồ sơ tùy chọn.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'windsurf',
    label: 'Windsurf',
    filePath: '~/.codeium/windsurf/mcp_config.json',
    note: 'Thêm vào mcp_config.json trong Windsurf Cascade rồi bấm Refresh MCP.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'vscode',
    label: 'VS Code (Local)',
    filePath: '.vscode/mcp.json',
    note: 'Chạy stdio cục bộ trên Node.js >= 22, không phụ thuộc gói bên thứ ba.',
    snippet: JSON.stringify(
      {
        servers: {
          sovana: {
            type: 'stdio',
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'antigravity',
    label: 'Antigravity / CLI',
    filePath: 'mcp_config.json',
    note: 'Zero-install qua npx -y sovana-mcp hoặc biên dịch bản Rust gốc từ sovana-lab/sovana.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'goose',
    label: 'Goose (Local)',
    filePath: '~/.config/goose/config.yaml',
    formatLabel: 'YAML',
    note: 'Chạy sovana-mcp cục bộ qua stdio trong Block Goose (hoặc chạy goose configure → Add Extension → Command-line Extension).',
    snippet: [
      'extensions:',
      '  sovana:',
      '    name: sovana',
      '    type: stdio',
      '    enabled: true',
      '    cmd: npx',
      '    args:',
      '      - -y',
      '      - sovana-mcp',
      '    timeout: 300',
    ].join('\n'),
  },
  {
    id: 'zed',
    label: 'Zed (Local)',
    filePath: '~/.config/zed/settings.json',
    note: 'Thêm vào context_servers của Zed để chạy cục bộ hoàn toàn offline qua Node.js >= 22 (không giới hạn tốc độ).',
    snippet: JSON.stringify(
      {
        context_servers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'cline',
    label: 'Cline (Local)',
    filePath: '~/.cline/data/settings/cline_mcp_settings.json',
    note: 'Chạy sovana-mcp cục bộ qua stdio trong Cline IDE extension, hỗ trợ so sánh đa phái và kho hồ sơ tùy chọn.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
            disabled: false,
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'roo-code',
    label: 'Roo Code (Local)',
    filePath: '.roo/mcp.json hoặc mcp_settings.json',
    note: 'Đặt trong .roo/mcp.json của dự án hoặc cài đặt toàn cục Roo Code để chạy sovana-mcp offline không giới hạn tốc độ.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
];

const HTTP_CURL_EXAMPLE = `curl -sS -X POST https://vanmenh-tuvi.vercel.app/api/agent \\
  -H "Content-Type: application/json" \\
  -d '{
    "action": "chart",
    "date": "1996-10-12",
    "time": "09:30",
    "gender": "female",
    "location": "Hà Nội",
    "school": "nam-phai",
    "format": "markdown"
  }'`;

const REMOTE_MCP_TOOLS_CATALOG: readonly { name: string; scope: string; desc: string }[] = [
  {
    name: 'cast_ziwei_bazi_chart',
    scope: 'Tử Vi & Tứ Trụ Bát Tự',
    desc: 'Lập lá số Tử Vi + Tứ Trụ Bát Tự gọn (< 8 KB), nhận chuẩn BirthInputV2, tôn trọng Giờ Mặt Trời thật (true-solar) và tự giữ 3 trụ khi chưa biết giờ sinh.',
  },
  {
    name: 'inspect_ziwei_detail',
    scope: 'Đào sâu không mất dữ liệu',
    desc: 'Truy vấn gom lô trong 1 lượt: khôi phục đầy đủ phụ tinh, 10 Đại Hạn, Bắc Phái Phi Tinh, 10 Đại Vận Bát Tự, từng cung chi tiết hoặc so sánh 3 phái.',
  },
  {
    name: 'get_grounded_reading',
    scope: 'Luận giải kiểm chứng',
    desc: 'Trả bài luận tiếng Việt trọn vẹn theo chủ đề (hỗ trợ topics: ["all"] hoặc "*"), kèm phân tích Bát Tự độc lập, trích đoạn cổ thư đầy đủ và URI vanmenh:// để đối chiếu.',
  },
  {
    name: 'rectify_birth_hour',
    scope: 'Khảo giờ Bayes',
    desc: 'Định giờ sinh nhiều bước không cần cơ sở dữ liệu bằng mã HMAC rectToken (<= 4 KB, TTL 30 phút, Zero-PII — các lượt tiếp theo gửi lại date, gender, location kèm rectToken và answer).',
  },
  {
    name: 'sweep_years',
    scope: 'Quét lưu niên <= 12 năm',
    desc: 'Quét chuỗi vận hạn Tử Vi & Bát Tự theo khoảng năm (tối đa 12 năm mỗi lượt gọi) để nghiệm lý quá khứ hoặc xem nhịp vận dài hạn.',
  },
  {
    name: 'ask_ziwei_master',
    scope: 'Hỏi đáp 7 chủ đề',
    desc: 'Giải đáp trọng tâm theo 7 chủ đề đời sống (công danh, tiền bạc, tình duyên, nhà đất, sức khỏe, con cái, năm hiện tại) kèm dẫn chứng cổ thư.',
  },
  {
    name: 'analyze_hop_ban_synastry',
    scope: 'Hợp Bàn 4 chế độ',
    desc: 'Đối chiếu 2 lá số giữ nguyên trường phái đã chọn theo đủ 4 chế độ (Hôn Nhân · HON_NHAN, Hợp Tác · HOP_TAC, Cha Mẹ–Con Cái · CHA_ME_CON_CAI, Bạn Bè–Đồng Nghiệp · BAN_BE_DONG_NGHIEP) và 8 đường Phi Hóa chéo.',
  },
  {
    name: 'cast_liuyao_iching',
    scope: 'Chu Dịch Lục Hào',
    desc: 'Gieo quẻ Lục Hào & Mai Hoa Dịch Số đính kèm nguyên văn quẻ từ, hào từ Chu Dịch cùng Tuần Không, Nguyệt Phá, Phục Thần.',
  },
  {
    name: 'cast_qimen_chart',
    scope: 'Kỳ Môn Độn Giáp',
    desc: 'Lập bàn Kỳ Môn Độn Giáp (Chai Bu) chấp nhận đầu vào BirthInputV2 thống nhất và tương thích ngược định dạng ngày giờ cũ.',
  },
  {
    name: 'resolve_vietnam_location',
    scope: 'GIS Việt Nam 63 ↔ 34',
    desc: 'Ánh xạ địa danh Việt Nam hai thời kỳ (696 huyện cũ ↔ 34 tỉnh/thành theo NQ 202/2025/QH15), tọa độ WGS-84 và múi giờ lịch sử trước 1975.',
  },
  {
    name: 'convert_vietnam_calendar',
    scope: 'Lịch Pháp DE440s',
    desc: 'Chuyển đổi Dương ↔ Âm (1900–2100) theo NASA JPL DE440s, gắn cờ 2.874 ngày lệch lịch Việt Nam UTC+7 vs Trung Quốc UTC+8 và trả mã băm SHA-256 cho cả hai chiều.',
  },
  {
    name: 'find_auspicious_dates',
    scope: 'Trạch Nhật',
    desc: 'Chấm điểm chọn ngày tốt cá nhân hóa (tối đa 93 ngày): 12 Trực, 28 Tú, Hoàng/Hắc Đạo & 6 Giờ Hoàng Đạo; mặc định trả gọn topDays + rangeSummary (bật includeAllDays: true để lấy đủ bảng từng ngày).',
  },
  {
    name: 'cast_western_natal',
    scope: 'Tây Phương JPL DE440s',
    desc: 'Lập bản đồ sao phương Tây chính xác < 0.37″ (19 thiên thể, 9 hệ cung + Polar Fallback >= 66.55°, Hellenistic Dignities & 4 Lots); nhận trực tiếp BirthInputV2 hoặc birth.utcIso.',
  },
  {
    name: 'compute_transits',
    scope: 'Vận hạn Transits',
    desc: 'Tính góc chiếu hành tinh lưu động (Transits) đối chiếu bản đồ sao gốc; hỗ trợ natal, birth hoặc trường phẳng BirthInputV2 cùng transitDate (kèm transitTime tùy chọn) hoặc transitUtcIso.',
  },
  {
    name: 'compute_synastry',
    scope: 'Hợp Bàn Tây Phương',
    desc: 'Đối chiếu tương hợp 2 bản đồ sao phương Tây (inter-aspects, house overlays & composite midpoints); personA và personB đều nhận chuẩn BirthInputV2 đầy đủ hoặc utcIso.',
  },
  {
    name: 'compute_profections',
    scope: 'Annual Profections',
    desc: 'Tính Chủ Tinh Lưu Niên (Lord of the Year) và cung kích hoạt Hellenistic; hỗ trợ birth, natal hoặc trường phẳng BirthInputV2 cùng targetAge, targetDate (YYYY-MM-DD) hoặc targetYear.',
  },
  {
    name: 'cast_vedic_chart',
    scope: 'Vedic / Jyotish',
    desc: 'Lập lá số chiêm tinh Ấn Độ (Sidereal Jyotish) hỗ trợ BirthInputV2 thống nhất, chọn Ayanamsa, 27 Nakshatra và chu kỳ vận hạn Vimshottari Dasha.',
  },
  {
    name: 'verify_or_reconstruct_chart',
    scope: 'Kiểm chứng OCR lá số',
    desc: 'Kiểm chứng hoặc tái lập lá số Tử Vi 12 cung từ dữ liệu OCR có cấu trúc (không nhận ảnh thô/base64): tự an lại và đối chiếu Mệnh/Cục/Chính tinh/Tứ Hóa khi có Thiên Bàn, hoặc kiểm tra bất biến 12 cung và suy ngược Thiên Can năm khi thiếu ngày giờ sinh.',
  },
  {
    name: 'rectify_from_life_events',
    scope: 'Khảo giờ từ dòng sự kiện',
    desc: 'Đối chiếu 12 giờ sinh (Tý..Hợi) từ các mốc sự kiện cuộc đời có năm cụ thể hoặc đoạn văn kể chuyện tiếng Việt (Đại Hạn + Lưu Niên + Tứ Hóa + cung chủ quản), kèm ngưỡng tin cậy HIGH_CONFIDENCE vs NEEDS_TIE_BREAKER và câu hỏi phân định.',
  },
];

const MCP_RESOURCE_TEMPLATES: readonly { uriTemplate: string; label: string; desc: string }[] = [
  {
    uriTemplate: 'vanmenh://excerpts/{id}',
    label: 'Trích đoạn cổ thư sạch',
    desc: 'Đọc nguyên văn trích đoạn nguồn cổ điển đã thẩm định gắn trong bài luận (JSON tĩnh, không chứa dữ liệu cá nhân).',
  },
  {
    uriTemplate: 'vanmenh://rules/{id}',
    label: 'Quy tắc luận giải chuẩn',
    desc: 'Tra cứu chi tiết quy tắc luận giải thuộc danh sách cho phép sạch; tự động chặn các quy tắc y khoa hoặc quy tắc chưa đủ nguồn.',
  },
];

const MCP_WORKFLOW_PROMPTS: readonly { name: string; title: string; desc: string }[] = [
  {
    name: 'read_full_chart_vi',
    title: 'Luận giải trọn bộ lá số',
    desc: 'Quy trình chuẩn tiếng Việt: lập lá số gọn → đào sâu phụ tinh/Đại Hạn → lấy bài luận kiểm chứng → đối chiếu trích đoạn vanmenh://.',
  },
  {
    name: 'unknown_hour_triage',
    title: 'Xử lý ca chưa biết giờ sinh',
    desc: 'Luận bảo toàn 3 trụ ngày/tháng/năm không bịa 12 cung, sau đó dẫn dắt người dùng qua các bước khảo giờ rectify_birth_hour.',
  },
  {
    name: 'compare_relationship_hopban',
    title: 'Đối chiếu Hợp Bàn 4 chế độ',
    desc: 'Khung phân tích tương hợp 2 lá số theo 4 chế độ (Hôn Nhân, Hợp Tác, Cha Mẹ–Con Cái, Bạn Bè–Đồng Nghiệp), giữ tuyệt đối ranh giới trường phái.',
  },
  {
    name: 'annual_timing_review',
    title: 'Rà soát vận hạn nhiều năm',
    desc: 'Kết hợp sweep_years và inspect_ziwei_detail để đối chiếu Đại Hạn, Lưu Niên và điểm chuyển vận trong giai đoạn tới 12 năm.',
  },
  {
    name: 'western_vedic_timing',
    title: 'Vận hạn Tây Phương & Vedic',
    desc: 'Chuỗi cast_western_natal → compute_transits / compute_profections / cast_vedic_chart dùng chung đầu vào BirthInputV2.',
  },
  {
    name: 'trach_nhat_date_picker',
    title: 'Chọn ngày tốt Trạch Nhật',
    desc: 'Chuẩn hóa địa danh bằng resolve_vietnam_location rồi chấm điểm chọn ngày tốt qua find_auspicious_dates (kèm đối chiếu lịch Âm–Dương).',
  },
];

function buildCursorInstallDeeplink(): string {
  const cfg = JSON.stringify({ url: REMOTE_MCP_URL });
  const b64 = typeof btoa === 'function' ? btoa(cfg) : '';
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=sovana&config=${encodeURIComponent(b64)}`;
}

function buildVsCodeInstallDeeplink(): string {
  const cfg = JSON.stringify({ name: 'sovana', type: 'http', url: REMOTE_MCP_URL });
  return `vscode:mcp/install?${encodeURIComponent(cfg)}`;
}

export function AgentsGuidePage({ onBack }: AgentsGuidePageProps) {
  const [activeRemoteClient, setActiveRemoteClient] = useState<RemoteClientId>('claude');
  const [activeLocalClient, setActiveLocalClient] = useState<LocalClientId>('claude');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const selectedRemote =
    REMOTE_MCP_CLIENTS.find((c) => c.id === activeRemoteClient) ?? REMOTE_MCP_CLIENTS[0];
  const selectedLocal =
    LOCAL_MCP_CLIENTS.find((c) => c.id === activeLocalClient) ?? LOCAL_MCP_CLIENTS[0];

  const handleCopy = async (key: string, text: string) => {
    const copied = await copyTextWithFallback(text);
    if (!isMountedRef.current || !copied) return;
    setCopiedKey(key);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }
    }, 2200);
  };

  return (
    <article
      className="mx-auto flex w-full max-w-[920px] flex-col gap-5 px-3 py-4 sm:px-5"
      aria-labelledby="agents-guide-heading"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          style={{ minHeight: '44px' }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại Lập Lá Số</span>
        </button>

        <div className="vm-agents-quicklinks flex flex-wrap items-center gap-2">
          {['/api/mcp', '/.well-known/mcp.json', '/openapi.json', '/skill.md', '/llms.txt', '/api/agent'].map(
            (href) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ minHeight: '44px' }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-secondary)] no-underline hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]"
              >
                <span>{href}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            ),
          )}
        </div>
      </div>

      {/* Hero + Track 1: Hosted Remote MCP (Recommended — Zero Install) */}
      <section className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-6">
        <span className="inline-block rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--astral-gold-ink)]">
          Remote MCP 2025-06-18 · sovana-vanmenh-mcp v2.0.1 · 19 Công Cụ · Zero Auth · Zero-PII
        </span>
        <h1
          id="agents-guide-heading"
          className="mt-3 mb-2 font-display text-2xl font-bold tracking-tight text-[var(--ink-deep)] sm:text-3xl"
        >
          Hướng Dẫn Kết Nối Cho AI Agents &amp; MCP
        </h1>
        <p className="m-0 max-w-[68ch] text-[15px] leading-relaxed text-[var(--ink-secondary)]">
          LLM không thể tự tính chính xác lịch Âm–Dương Việt Nam, giờ Mặt Trời thật hay an đủ 105+9 sao Tử Vi.
          Chọn <strong className="text-[var(--ink-deep)]">Lộ trình 1 (Hosted Remote MCP)</strong> để dán 1 đường link dùng ngay không cần cài đặt, hoặc{' '}
          <strong className="text-[var(--ink-deep)]">Lộ trình 2 (Local Stdio MCP)</strong> khi cần chạy offline không giới hạn tốc độ.
        </p>

        {/* Track 1 Instant Remote MCP Card */}
        <div
          data-testid="remote-mcp-connect-card"
          className="mt-4 rounded-xl border border-[var(--vermilion-border)] bg-[var(--bg-recessed)] p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Globe size={16} className="shrink-0 text-[var(--vermilion-ink)]" aria-hidden="true" />
            <h2 className="m-0 text-sm font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
              Lộ Trình 1 (Khuyên Dùng) · Hosted Remote MCP — Không Cần Cài Node.js
            </h2>
          </div>
          <p className="mt-1.5 mb-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
            Chuẩn <code className="font-code text-xs text-[var(--ink-deep)]">Streamable HTTP 2025-06-18</code>, không cần đăng nhập hay API key (20 req/phút ẩn danh · 120 req/phút có API key). Dán 1 dòng URL vào Claude, Cursor, VS Code, ChatGPT Connectors, Gemini CLI, Goose, Zed, Cline hoặc Roo Code:
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code
              data-testid="remote-mcp-url-value"
              className="font-code min-w-0 flex-1 basis-[220px] break-all rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--ink-deep)] select-all"
            >
              {REMOTE_MCP_URL}
            </code>
            <button
              type="button"
              data-testid="copy-remote-mcp-url-btn"
              onClick={() => void handleCopy('remote-mcp-url', REMOTE_MCP_URL)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2 text-xs font-semibold text-[var(--vermilion-cta-text)] hover:bg-[var(--vermilion-hover)] cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'remote-mcp-url' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedKey === 'remote-mcp-url' ? 'Đã chép URL!' : 'Sao chép URL MCP'}</span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href="https://claude.ai/settings/connectors"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleCopy('claude-mcp', REMOTE_MCP_URL)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-canvas)]"
            >
              <span>Mở Claude Connectors</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a
              href="https://platform.openai.com/docs/mcp"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleCopy('chatgpt-mcp', REMOTE_MCP_URL)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-canvas)]"
            >
              <span>Hướng dẫn OpenAI / ChatGPT MCP</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a
              href={buildCursorInstallDeeplink()}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-canvas)]"
            >
              <span>Cài 1-click vào Cursor</span>
            </a>
            <a
              href={buildVsCodeInstallDeeplink()}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-canvas)]"
            >
              <span>Cài 1-click vào VS Code</span>
            </a>
            <button
              type="button"
              data-testid="copy-gemini-mcp-cmd-btn"
              onClick={() =>
                void handleCopy(
                  'gemini-mcp',
                  `gemini mcp add --transport http sovana ${REMOTE_MCP_URL}`,
                )
              }
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-canvas)] cursor-pointer"
            >
              {copiedKey === 'gemini-mcp' ? <Check size={13} aria-hidden="true" /> : <Terminal size={13} aria-hidden="true" />}
              <span>{copiedKey === 'gemini-mcp' ? 'Đã chép lệnh Gemini CLI!' : 'Kết nối Gemini CLI (1 lệnh)'}</span>
            </button>
          </div>

          {/* 1-Click Remote MCP Config Tabs */}
          <div className="mt-4">
            <div className="mb-2.5 flex flex-wrap gap-2" role="tablist" aria-label="Cấu hình Remote MCP theo ứng dụng">
              {REMOTE_MCP_CLIENTS.map((client, index) => {
                const active = activeRemoteClient === client.id;
                return (
                  <button
                    key={client.id}
                    id={`remote-mcp-tab-${client.id}`}
                    type="button"
                    role="tab"
                    tabIndex={active ? 0 : -1}
                    aria-selected={active}
                    aria-controls="remote-mcp-panel"
                    onClick={() => setActiveRemoteClient(client.id)}
                    onKeyDown={(e) =>
                      handleRovingTabKeyDown(e, index, REMOTE_MCP_CLIENTS.length, (nextIdx) => {
                        const nextClient = REMOTE_MCP_CLIENTS[nextIdx];
                        if (nextClient) setActiveRemoteClient(nextClient.id);
                      })
                    }
                    style={{ minHeight: '44px' }}
                    className={cn(
                      'inline-flex min-h-[44px] items-center rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--vermilion-ink)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--border-strong)]',
                    )}
                  >
                    {client.label}
                  </button>
                );
              })}
            </div>

            <div
              id="remote-mcp-panel"
              className="overflow-hidden rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)]"
              role="tabpanel"
              aria-labelledby={`remote-mcp-tab-${selectedRemote.id}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] px-3.5 py-2">
                <span className="min-w-0 break-all font-code text-xs font-medium text-[var(--ink-secondary)] sm:break-normal">
                  {selectedRemote.filePath}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(`remote-${selectedRemote.id}`, selectedRemote.snippet)}
                  style={{ minHeight: '44px' }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {copiedKey === `remote-${selectedRemote.id}` ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                  <span>
                    {copiedKey === `remote-${selectedRemote.id}`
                      ? `Đã sao chép ${selectedRemote.formatLabel ?? 'JSON'}`
                      : `Sao chép ${selectedRemote.formatLabel ?? 'JSON'}`}
                  </span>
                </button>
              </div>
              <pre
                className="vm-code-block m-0 overflow-x-auto p-3.5 font-code text-[12.5px] leading-relaxed text-[var(--ink-deep)]"
                tabIndex={0}
                role="region"
                aria-label={`Cấu hình Remote MCP cho ${selectedRemote.label}`}
              >
                <code>{selectedRemote.snippet}</code>
              </pre>
              <p className="m-0 border-t border-[var(--border-fine)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {selectedRemote.note}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 19 Tools, 2 Resource Templates & 6 Canonical Prompts */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-6"
        aria-labelledby="agents-tools-heading"
      >
        <h2 id="agents-tools-heading" className="mb-1.5 mt-0 text-lg font-bold text-[var(--ink-deep)]">
          1. 19 Công Cụ Remote MCP v2, 2 Tài Nguyên Trích Đoạn &amp; 6 Prompt Chuẩn
        </h2>
        <p className="mt-0 mb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Cả hai nhóm công cụ Phương Đông (Tử Vi, Bát Tự, Kỳ Môn, Trạch Nhật) và Phương Tây / Vedic đều nhận chuẩn đầu vào <code className="font-code text-xs text-[var(--ink-deep)]">BirthInputV2</code> (<code className="font-code text-xs text-[var(--ink-deep)]">date</code>, <code className="font-code text-xs text-[var(--ink-deep)]">time</code>, <code className="font-code text-xs text-[var(--ink-deep)]">location</code>) đồng thời tương thích ngược <code className="font-code text-xs text-[var(--ink-deep)]">utcIso</code>, <code className="font-code text-xs text-[var(--ink-deep)]">birth/natal</code> lồng nhau và <code className="font-code text-xs text-[var(--ink-deep)]">year/month/day</code>. Lưu ý: <code className="font-code text-xs text-[var(--ink-deep)]">rectify_birth_hour</code>, <code className="font-code text-xs text-[var(--ink-deep)]">ask_ziwei_master</code> và <code className="font-code text-xs text-[var(--ink-deep)]">analyze_hop_ban_synastry</code> nhận tên địa danh <code className="font-code text-xs text-[var(--ink-deep)]">location</code> (tỉnh/thành Việt Nam hoặc thành phố toàn cầu, không nhận tọa độ <code className="font-code text-xs text-[var(--ink-deep)]">lat/lon</code> thuần), còn nhóm GIS và Tây Phương / Vedic hỗ trợ cả tọa độ <code className="font-code text-xs text-[var(--ink-deep)]">latitude/longitude</code> + <code className="font-code text-xs text-[var(--ink-deep)]">tzOffsetMinutes</code>. Mọi công cụ đều khai báo <code className="font-code text-xs text-[var(--ink-deep)]">outputSchema</code> và trả song song Markdown gọn + <code className="font-code text-xs text-[var(--ink-deep)]">structuredContent</code> kèm mã băm SHA-256.
        </p>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {REMOTE_MCP_TOOLS_CATALOG.map((tool) => (
            <div
              key={tool.name}
              className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="break-all font-code text-[13px] font-bold text-[var(--vermilion-ink)]">
                  {tool.name}
                </code>
                <span className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[13px] font-semibold text-[var(--ink-secondary)]">
                  {tool.scope}
                </span>
              </div>
              <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{tool.desc}</p>
            </div>
          ))}
        </div>

        {/* 2 Static Resource Templates */}
        <h3 className="mt-6 mb-2.5 text-base font-bold text-[var(--ink-deep)]">
          2 Mẫu Tài Nguyên Tĩnh Không PII (MCP Resources)
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {MCP_RESOURCE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.uriTemplate}
              className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="break-all font-code text-[13px] font-bold text-[var(--astral-gold-ink)]">
                  {tpl.uriTemplate}
                </code>
                <span className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[13px] font-semibold text-[var(--ink-secondary)]">
                  {tpl.label}
                </span>
              </div>
              <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{tpl.desc}</p>
            </div>
          ))}
        </div>

        {/* 6 Canonical Prompts */}
        <h3 className="mt-6 mb-2.5 text-base font-bold text-[var(--ink-deep)]">
          6 Quy Trình Mẫu Chuẩn (MCP Prompts)
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {MCP_WORKFLOW_PROMPTS.map((prompt) => (
            <div
              key={prompt.name}
              className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="break-all font-code text-[13px] font-bold text-[var(--ink-deep)]">
                  {prompt.name}
                </code>
                <span className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[13px] font-semibold text-[var(--ink-secondary)]">
                  {prompt.title}
                </span>
              </div>
              <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{prompt.desc}</p>
            </div>
          ))}
        </div>

        {/* Multi-Step Agent Workflows */}
        <h3 className="mt-6 mb-2.5 text-base font-bold text-[var(--ink-deep)]">
          Chuỗi Phối Hợp Công Cụ Đa Bước Khuyên Dùng
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5">
            <strong className="text-[13.5px] text-[var(--ink-deep)]">Địa danh → Khảo giờ sinh chưa rõ</strong>
            <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              Gọi <code className="break-all font-code text-xs text-[var(--ink-deep)]">resolve_vietnam_location</code> để chuẩn hóa địa danh &amp; múi giờ lịch sử, lập lá số 3 trụ an toàn, rồi chạy <code className="break-all font-code text-xs text-[var(--ink-deep)]">rectify_birth_hour</code> (mỗi lượt tiếp theo gửi lại <code className="font-code text-xs">date</code>, <code className="font-code text-xs">gender</code>, <code className="font-code text-xs">location</code> cùng <code className="font-code text-xs">rectToken</code> và <code className="font-code text-xs">answer</code>) đến khi khóa giờ.
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5">
            <strong className="text-[13.5px] text-[var(--ink-deep)]">Tây Phương &amp; Vedic (Transits / Profections)</strong>
            <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              Truyền cùng một khối <code className="font-code text-xs text-[var(--ink-deep)]">BirthInputV2</code> vào <code className="break-all font-code text-xs text-[var(--ink-deep)]">cast_western_natal</code> hoặc <code className="break-all font-code text-xs text-[var(--ink-deep)]">cast_vedic_chart</code>, nối tiếp <code className="break-all font-code text-xs text-[var(--ink-deep)]">compute_transits</code> (<code className="font-code text-xs">transitDate</code> + <code className="font-code text-xs">transitTime</code>) và <code className="break-all font-code text-xs text-[var(--ink-deep)]">compute_profections</code> (<code className="font-code text-xs">targetDate</code> hoặc <code className="font-code text-xs">targetYear</code>).
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5">
            <strong className="text-[13.5px] text-[var(--ink-deep)]">Chọn ngày Trạch Nhật cá nhân hóa</strong>
            <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              Chuẩn hóa nơi sinh bằng <code className="break-all font-code text-xs text-[var(--ink-deep)]">resolve_vietnam_location</code>, gọi <code className="break-all font-code text-xs text-[var(--ink-deep)]">find_auspicious_dates</code> kèm <code className="font-code text-xs">birth</code> để lấy bảng ngày đẹp gọn (<code className="font-code text-xs">topDays</code> + <code className="font-code text-xs">rangeSummary</code>; bật <code className="font-code text-xs">includeAllDays: true</code> khi cần đủ từng ngày), rồi đối chiếu Âm–Dương với <code className="break-all font-code text-xs text-[var(--ink-deep)]">convert_vietnam_calendar</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Track 2 — Local Stdio MCP (Offline Unlimited Rate) */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-6"
        aria-labelledby="agents-mcp-setup"
      >
        <h2 id="agents-mcp-setup" className="m-0 text-lg font-bold text-[var(--ink-deep)]">
          2. Lộ Trình 2 · Local Stdio MCP (sovana-mcp — Chạy Offline Không Giới Hạn)
        </h2>
        <p className="mt-1.5 mb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Phù hợp khi cần chạy cục bộ hoàn toàn offline, không giới hạn tốc độ, so sánh đa trường phái (<code className="font-code text-xs">both</code> / <code className="font-code text-xs">all</code>) hoặc dùng kho hồ sơ cục bộ tùy chọn (<code className="font-code text-xs">manage_dossier</code>). Yêu cầu Node.js &gt;= 22.
        </p>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-sm text-[var(--ink-deep)]">
            <Terminal size={15} className="shrink-0 text-[var(--vermilion-ink)]" aria-hidden="true" />
            <code className="font-code text-[13.5px] font-semibold">npx -y sovana-mcp</code>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy('npx', 'npx -y sovana-mcp')}
            style={{ minHeight: '44px' }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-3.5 py-2 text-xs font-semibold text-[var(--vermilion-cta-text)] hover:bg-[var(--vermilion-hover)] cursor-pointer"
          >
            {copiedKey === 'npx' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copiedKey === 'npx' ? 'Đã sao chép' : 'Sao chép lệnh'}</span>
          </button>
        </div>

        <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Chọn ứng dụng AI Agent cục bộ">
          {LOCAL_MCP_CLIENTS.map((client, index) => {
            const active = activeLocalClient === client.id;
            return (
              <button
                key={client.id}
                id={`local-mcp-tab-${client.id}`}
                type="button"
                role="tab"
                tabIndex={active ? 0 : -1}
                aria-selected={active}
                aria-controls="local-mcp-panel"
                onClick={() => setActiveLocalClient(client.id)}
                onKeyDown={(e) =>
                  handleRovingTabKeyDown(e, index, LOCAL_MCP_CLIENTS.length, (nextIdx) => {
                    const nextClient = LOCAL_MCP_CLIENTS[nextIdx];
                    if (nextClient) setActiveLocalClient(nextClient.id);
                  })
                }
                style={{ minHeight: '44px' }}
                className={cn(
                  'inline-flex min-h-[44px] items-center rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-[var(--vermilion-ink)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:border-[var(--border-strong)]',
                )}
              >
                {client.label}
              </button>
            );
          })}
        </div>

        <div
          id="local-mcp-panel"
          className="overflow-hidden rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)]"
          role="tabpanel"
          aria-labelledby={`local-mcp-tab-${selectedLocal.id}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] px-3.5 py-2">
            <span className="min-w-0 break-all font-code text-xs font-medium text-[var(--ink-secondary)] sm:break-normal">
              {selectedLocal.filePath}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy(`local-${selectedLocal.id}`, selectedLocal.snippet)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {copiedKey === `local-${selectedLocal.id}` ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span>
                {copiedKey === `local-${selectedLocal.id}`
                  ? `Đã sao chép ${selectedLocal.formatLabel ?? 'JSON'}`
                  : `Sao chép ${selectedLocal.formatLabel ?? 'JSON'}`}
              </span>
            </button>
          </div>
          <pre
            className="vm-code-block m-0 overflow-x-auto p-3.5 font-code text-[12.5px] leading-relaxed text-[var(--ink-deep)]"
            tabIndex={0}
            role="region"
            aria-label={`Cấu hình Local Stdio MCP JSON cho ${selectedLocal.label}`}
          >
            <code>{selectedLocal.snippet}</code>
          </pre>
          <p className="m-0 border-t border-[var(--border-fine)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            {selectedLocal.note}
          </p>
        </div>

        {/* Comparison Table */}
        <div
          className="vm-agents-table-wrap mt-4 overflow-x-auto rounded-lg border border-[var(--border-fine)]"
          tabIndex={0}
          role="region"
          aria-label="So sánh Lộ trình 1 Remote MCP và Lộ trình 2 Local Stdio MCP"
        >
          <table className="w-full border-collapse text-left text-[13px] sm:text-[13.5px]">
            <thead>
              <tr className="border-b border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]">
                <th className="p-3 font-bold">Tiêu chí</th>
                <th className="p-3 font-bold">Lộ trình 1: Remote MCP (/api/mcp · 2025-06-18)</th>
                <th className="p-3 font-bold">Lộ trình 2: Local Stdio (sovana-mcp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-fine)] text-[var(--ink-secondary)]">
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Cài đặt &amp; Tương thích</td>
                <td className="p-3">Không cần cài Node.js; dùng ngay trên Claude, Cursor, VS Code, ChatGPT Connectors, Gemini CLI, Goose, Zed, Cline, Roo Code</td>
                <td className="p-3">Chạy offline cục bộ qua <code className="font-code">npx -y sovana-mcp</code> (Node.js &gt;= 22 hoặc bản Rust)</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Bề mặt công cụ &amp; Luận giải</td>
                <td className="p-3">19 công cụ (kèm đào sâu <code className="font-code">inspect_ziwei_detail</code>, <code className="font-code">get_grounded_reading</code>, <code className="font-code">cast_vedic_chart</code>, <code className="font-code">verify_or_reconstruct_chart</code>, <code className="font-code">rectify_from_life_events</code>), 2 Resource Templates, 6 Prompts</td>
                <td className="p-3">16 công cụ cục bộ (15 công cụ lõi + so sánh đa phái <code className="font-code">both</code>/<code className="font-code">all</code> + tùy chọn <code className="font-code">manage_dossier</code>)</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Tốc độ &amp; Giới hạn</td>
                <td className="p-3">Stateless HTTPS · 20 req/phút (ẩn danh) · 120 req/phút (API key) · Zero-PII</td>
                <td className="p-3">Không giới hạn tốc độ · xử lý hoàn toàn trên máy người dùng</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Tự phát hiện máy đọc</td>
                <td className="p-3">/.well-known/mcp.json · /openapi.json · /llms.txt · /skill.md · GET /api/mcp</td>
                <td className="p-3">server.json · smithery.yaml · glama.json</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Direct HTTP Oracle & Open-Source Resources */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-6"
        aria-labelledby="agents-http-heading"
      >
        <h2 id="agents-http-heading" className="m-0 text-lg font-bold text-[var(--ink-deep)]">
          3. Gọi Trực Tiếp HTTP APIs (/api/agent, /api/west/*, /api/hop-ban &amp; /api/trach-nhat)
        </h2>
        <p className="mt-1.5 mb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Dành cho script hoặc bot gọi REST trực tiếp không qua MCP (hỗ trợ <code className="font-code text-xs">GET</code>/<code className="font-code text-xs">HEAD</code>/<code className="font-code text-xs">POST /api/agent</code> 25 req/phút/IP và <code className="font-code text-xs">POST /api/trach-nhat</code> 60 req/phút/IP). Xem đầy đủ lược đồ tại{' '}
          <a href="/openapi.json" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--vermilion-ink)] underline">
            /openapi.json
          </a>
          .
        </p>

        <div className="overflow-hidden rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] px-3.5 py-2">
            <span className="min-w-0 break-all font-code text-xs font-medium text-[var(--ink-secondary)] sm:break-normal">
              POST https://vanmenh-tuvi.vercel.app/api/agent
            </span>
            <button
              type="button"
              onClick={() => void handleCopy('curl', HTTP_CURL_EXAMPLE)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {copiedKey === 'curl' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedKey === 'curl' ? 'Đã sao chép curl' : 'Sao chép curl'}</span>
            </button>
          </div>
          <pre
            className="vm-code-block m-0 overflow-x-auto p-3.5 font-code text-[12.5px] leading-relaxed text-[var(--ink-deep)]"
            tabIndex={0}
            role="region"
            aria-label="Ví dụ lệnh curl gọi HTTP Oracle /api/agent"
          >
            <code>{HTTP_CURL_EXAMPLE}</code>
          </pre>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <a
            href="/.well-known/mcp.json"
            target="_blank"
            rel="noopener noreferrer"
            style={{ minHeight: '44px' }}
            className="flex flex-col gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 no-underline transition-colors hover:border-[var(--border-strong)]"
          >
            <strong className="text-sm text-[var(--ink-deep)]">/.well-known/mcp.json &amp; /openapi.json</strong>
            <span className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              Tệp tự phát hiện Remote MCP 2025-06-18 và đặc tả OpenAPI 3.1 công khai cho AI clients
            </span>
          </a>
          <a
            href="https://github.com/sovana-lab/sovana"
            target="_blank"
            rel="noopener noreferrer"
            style={{ minHeight: '44px' }}
            className="flex flex-col gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 no-underline transition-colors hover:border-[var(--border-strong)]"
          >
            <strong className="text-sm text-[var(--ink-deep)]">sovana-lab/sovana (Apache-2.0)</strong>
            <span className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              Lõi tính toán tất định mã nguồn mở (Rust + WASM + TS + Python lockstep) &amp; sovana-mcp
            </span>
          </a>
          <a
            href="https://github.com/sovana-lab/sovana/discussions"
            target="_blank"
            rel="noopener noreferrer"
            style={{ minHeight: '44px' }}
            className="flex flex-col gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 no-underline transition-colors hover:border-[var(--border-strong)]"
          >
            <strong className="text-sm text-[var(--ink-deep)]">SOVANA × VẬN MỆNH Discussions</strong>
            <span className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              Cộng đồng góp ý, hỏi đáp MCP &amp; đối chiếu lá số trên GitHub Discussions
            </span>
          </a>
        </div>
      </section>
    </article>
  );
}
