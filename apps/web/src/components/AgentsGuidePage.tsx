import { useState } from 'react';
import { ArrowLeft, Check, Copy, ExternalLink, Terminal } from 'lucide-react';
import { copyTextWithFallback } from '../lib/clipboard';

interface AgentsGuidePageProps {
  onBack: () => void;
}

type ClientId = 'claude' | 'cursor' | 'windsurf' | 'vscode' | 'antigravity';

interface ClientConfigSpec {
  id: ClientId;
  label: string;
  filePath: string;
  note: string;
  snippet: string;
}

const MCP_CLIENTS: readonly ClientConfigSpec[] = [
  {
    id: 'claude',
    label: 'Claude Desktop',
    filePath: 'claude_desktop_config.json',
    note: 'Dán vào mục mcpServers trong file cấu hình Claude Desktop rồi khởi động lại ứng dụng.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp@0.4.0'],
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
    note: 'Đặt ở thư mục gốc workspace hoặc ~/.cursor/mcp.json để Cursor Agent tự nhận 10 công cụ SOVANA.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp@0.4.0'],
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
            args: ['-y', 'sovana-mcp@0.4.0'],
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
    note: 'Hỗ trợ VS Code Copilot Agent Mode với chuẩn stdio MCP 2025-03-26.',
    snippet: JSON.stringify(
      {
        servers: {
          sovana: {
            type: 'stdio',
            command: 'npx',
            args: ['-y', 'sovana-mcp@0.4.0'],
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
    filePath: 'mcp_config.json (hoặc chạy trực tiếp)',
    note: 'Chạy zero-install bằng Node.js >= 22, không cần API key, không phụ thuộc gói bên thứ ba.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          sovana: {
            command: 'npx',
            args: ['-y', 'sovana-mcp@0.4.0'],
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

const MCP_TOOLS: readonly { name: string; scope: string; desc: string }[] = [
  {
    name: 'resolve_vietnam_location',
    scope: 'GIS 63 ↔ 34 tỉnh',
    desc: 'Ánh xạ địa danh Việt Nam hai thời kỳ (696 huyện cũ ↔ 34 tỉnh/thành mới theo NQ 202/2025/QH15), tọa độ WGS-84 & múi giờ lịch sử trước 1975.',
  },
  {
    name: 'convert_vietnam_calendar',
    scope: 'DE440s 1900–2100',
    desc: 'Chuyển đổi Dương ↔ Âm theo NASA JPL DE440s, tự gắn cờ 2.874 ngày lệch lịch VN UTC+7 và CN UTC+8 (1968, 1985, 2007, 2030).',
  },
  {
    name: 'compile_ziwei_chart',
    scope: '3 trường phái độc lập',
    desc: 'Lập lá số Tử Vi tách biệt nam-phai (105+9 sao), toan-thu (105+9 sao) và bac-phai-phi-tinh (104+9 sao, 12×12 Phi Cung Tứ Hóa, Tự Hóa, Lai Nhân Cung).',
  },
  {
    name: 'compile_bazi_chart',
    scope: 'Tứ Trụ Bát Tự',
    desc: 'Lập Bát Tự định lượng: 10 Đại Vận, Lưu Niên/Lưu Nguyệt, Hợp–Xung–Hình–Hại–Phá, Tam Hợp/Tam Hội, Điều Hậu Cùng Thông Bảo Giám & Phù Ức.',
  },
  {
    name: 'cast_iching_hexagram',
    scope: 'Tăng San Bốc Dịch',
    desc: 'Gieo và giải đoán Lục Hào / Mai Hoa Dịch Số: Tuần Không, Nguyệt Phá, Ám Động, Phục Thần (phiBlocksPhuc), Hóa Tiến/Thoái/Hồi Đầu Khắc.',
  },
  {
    name: 'compare_charts_hopban',
    scope: 'Hợp Bàn 3 chế độ v0.4.0',
    desc: 'Đối chiếu tương hợp 2 lá số theo 3 chế độ (HON_NHAN · HOP_TAC · CHA_ME_CON_CAI): Tử Vi Phi Tứ Hóa + Bát Tự Hỷ Dụng Thần, kèm mã băm RFC 8785 SHA-256 kiểm chứng.',
  },
  {
    name: 'find_auspicious_dates',
    scope: 'Trạch Nhật',
    desc: 'Chấm điểm chọn ngày tốt cá nhân hóa (tối đa 93 ngày): 12 Trực, 28 Tú, Hoàng/Hắc Đạo ngày & 6 Giờ Hoàng Đạo, đồng nhất 100% dungThanSynthesis với /api/trach-nhat.',
  },
  {
    name: 'sweep_past_years',
    scope: 'Nghiệm lý 1–15 năm',
    desc: 'Quét chuỗi 1–15 năm (Đại Hạn, Lưu Niên/Tiểu Hạn, Lưu Niên Tứ Hóa, topAnnualShifts & Định Tạp Cục) để kiểm chứng quá khứ hoặc dự báo dài hạn.',
  },
  {
    name: 'rectify_birth_hour',
    scope: 'Định Giờ Bayes',
    desc: 'Định bàn giờ sinh mù 12 canh giờ bằng tối ưu entropy Shannon (init/step) qua bộ câu hỏi chuẩn hóa, trả về probMicro và lockedShichenBranch.',
  },
  {
    name: 'manage_dossier',
    scope: 'Destiny Memory (opt-in)',
    desc: 'Lưu trữ hồ sơ & sự kiện nghiệm lý cục bộ (chỉ bật khi khai báo SOVANA_DOSSIER_DIR; giới hạn 256 KB, atomic write, tắt mặc định).',
  },
];

export function AgentsGuidePage({ onBack }: AgentsGuidePageProps) {
  const [activeClient, setActiveClient] = useState<ClientId>('claude');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedClient = MCP_CLIENTS.find((c) => c.id === activeClient) ?? MCP_CLIENTS[0];

  const handleCopy = async (key: string, text: string) => {
    await copyTextWithFallback(text);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2200);
  };

  return (
    <article className="vm-agents-page" aria-labelledby="agents-guide-heading">
      <div className="vm-agents-topbar">
        <button
          type="button"
          className="vm-btn vm-btn-sm"
          style={{ minHeight: '44px' }}
          onClick={onBack}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại Lập Lá Số</span>
        </button>

        <div className="vm-agents-quicklinks">
          <a href="/skill.md" target="_blank" rel="noopener noreferrer" className="vm-btn vm-btn-sm" style={{ minHeight: '44px', textDecoration: 'none' }}>
            <span>/skill.md</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
          <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="vm-btn vm-btn-sm" style={{ minHeight: '44px', textDecoration: 'none' }}>
            <span>/llms.txt</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
          <a href="/api/agent" target="_blank" rel="noopener noreferrer" className="vm-btn vm-btn-sm" style={{ minHeight: '44px', textDecoration: 'none' }}>
            <span>/api/agent</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      </div>

      <section className="vm-agents-hero">
        <span className="vm-hero-kicker">
          AGPL-3.0 Open Source · Zero Auth · RFC 8785 SHA-256 · sovana-mcp@0.4.0
        </span>
        <h1 id="agents-guide-heading" className="vm-agents-title">
          Hướng Dẫn Kết Nối Cho AI Agents &amp; MCP
        </h1>
        <p className="vm-agents-lead">
          LLM không thể tự tính chính xác lịch Âm–Dương Việt Nam, giờ Mặt Trời thật hay an 109 sao Tử Vi.
          Kết nối trực tiếp <strong>SOVANA MCP</strong> (<code>npx -y sovana-mcp@0.4.0</code>) hoặc gọi{' '}
          <strong>HTTP Oracle</strong> (<code>/api/agent</code>, <code>POST /api/hop-ban</code> &amp; <code>POST /api/trach-nhat</code>) để nhận kết quả tất định, đồng nhất 100% trên lõi v0.4.0 và kiểm chứng bằng mã băm SHA-256.
        </p>

        <div className="vm-agents-cmd-bar">
          <div className="vm-agents-cmd-text">
            <Terminal size={15} aria-hidden="true" />
            <code>npx -y sovana-mcp@0.4.0</code>
          </div>
          <button
            type="button"
            className="vm-btn vm-btn-sm vm-btn-ink"
            style={{ minHeight: '44px' }}
            onClick={() => void handleCopy('npx', 'npx -y sovana-mcp@0.4.0')}
          >
            {copiedKey === 'npx' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copiedKey === 'npx' ? 'Đã sao chép' : 'Sao chép lệnh'}</span>
          </button>
        </div>
      </section>

      <section className="vm-agents-card" aria-labelledby="agents-mcp-setup">
        <div className="vm-agents-card-head">
          <div>
            <h2 id="agents-mcp-setup" className="vm-agents-h2">
              1. Cài đặt Local Stdio MCP (Khuyên dùng — Đầy đủ tính năng v0.4.0)
            </h2>
            <p className="vm-agents-sub">
              Chạy trực tiếp trên máy người dùng (0 giới hạn tốc độ, hỗ trợ đủ 3 phái Tử Vi gồm Bắc Phái Phi Tinh, Hợp Bàn 3 chế độ, Bát Tự 10 Đại Vận, Lục Hào Tăng San Bốc Dịch và Trạch Nhật Chọn Ngày Tốt đồng nhất 100% với bản Web).
            </p>
          </div>
        </div>

        <div className="vm-client-tabs" role="tablist" aria-label="Chọn ứng dụng AI Agent">
          {MCP_CLIENTS.map((client) => (
            <button
              key={client.id}
              type="button"
              role="tab"
              aria-selected={activeClient === client.id}
              className={`vm-btn vm-btn-sm ${activeClient === client.id ? 'vm-btn-ink' : ''}`}
              style={{ minHeight: '44px' }}
              onClick={() => setActiveClient(client.id)}
            >
              {client.label}
            </button>
          ))}
        </div>

        <div className="vm-agents-snippet-box" role="tabpanel">
          <div className="vm-agents-snippet-header">
            <span className="vm-agents-filepath">{selectedClient.filePath}</span>
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              style={{ minHeight: '44px' }}
              onClick={() => void handleCopy(`client-${selectedClient.id}`, selectedClient.snippet)}
            >
              {copiedKey === `client-${selectedClient.id}` ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span>{copiedKey === `client-${selectedClient.id}` ? 'Đã sao chép JSON' : 'Sao chép JSON'}</span>
            </button>
          </div>
          <pre
            className="vm-code-block"
            tabIndex={0}
            role="region"
            aria-label={`Cấu hình MCP JSON cho ${selectedClient.label}`}
          >
            <code>{selectedClient.snippet}</code>
          </pre>
          <p className="vm-agents-note">{selectedClient.note}</p>
        </div>
      </section>

      <section className="vm-agents-card" aria-labelledby="agents-tools-heading">
        <h2 id="agents-tools-heading" className="vm-agents-h2">
          2. 10 Công Cụ Tất Định Trong sovana-mcp@0.4.0
        </h2>
        <div className="vm-agents-tool-grid">
          {MCP_TOOLS.map((tool) => (
            <div key={tool.name} className="vm-agents-tool-item">
              <div className="vm-agents-tool-top">
                <code className="vm-agents-tool-name">{tool.name}</code>
                <span className="vm-agents-badge">{tool.scope}</span>
              </div>
              <p className="vm-agents-tool-desc">{tool.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="vm-agents-card" aria-labelledby="agents-http-heading">
        <h2 id="agents-http-heading" className="vm-agents-h2">
          3. Gọi Trực Tiếp HTTP Oracle (/api/agent &amp; /api/trach-nhat — Không Cần Cài Đặt)
        </h2>
        <p className="vm-agents-sub">
          Phù hợp cho agent trên nền web, bot tự động hoặc tác vụ nhanh không cần cài Node.js cục bộ (miễn phí, không cần API key, hỗ trợ <code>GET</code>/<code>HEAD</code>/<code>POST /api/agent</code> 25 req/phút/IP và <code>POST /api/trach-nhat</code> 60 req/phút/IP, JSON &amp; Markdown).
        </p>

        <div className="vm-agents-snippet-box">
          <div className="vm-agents-snippet-header">
            <span className="vm-agents-filepath">POST https://vanmenh-tuvi.vercel.app/api/agent</span>
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              style={{ minHeight: '44px' }}
              onClick={() => void handleCopy('curl', HTTP_CURL_EXAMPLE)}
            >
              {copiedKey === 'curl' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedKey === 'curl' ? 'Đã sao chép curl' : 'Sao chép curl'}</span>
            </button>
          </div>
          <pre
            className="vm-code-block"
            tabIndex={0}
            role="region"
            aria-label="Ví dụ lệnh curl gọi HTTP Oracle /api/agent"
          >
            <code>{HTTP_CURL_EXAMPLE}</code>
          </pre>
        </div>

        <div
          className="vm-agents-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Bảng so sánh Local Stdio MCP và Hosted HTTP API"
        >
          <table className="vm-agents-table">
            <thead>
              <tr>
                <th>Tiêu chí</th>
                <th>Local Stdio MCP (sovana-mcp@0.4.0)</th>
                <th>Hosted HTTP (/api/agent, /api/hop-ban &amp; /api/trach-nhat)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Trường phái Tử Vi</td>
                <td>nam-phai, toan-thu, bac-phai-phi-tinh, both, all</td>
                <td>nam-phai, toan-thu, bac-phai-phi-tinh (đồng nhất v0.4.0, lộ trình 10 Đại Vận 100 năm)</td>
              </tr>
              <tr>
                <td>Hợp Bàn, Bát Tự, Lục Hào &amp; Trạch Nhật</td>
                <td>Hợp Bàn 3 chế độ (HON_NHAN/HOP_TAC/CHA_ME_CON_CAI), 10 Đại Vận, Điều Hậu, phiBlocksPhuc &amp; find_auspicious_dates</td>
                <td>/api/agent (KB 1.683 luật + synastry 3 chế độ), POST /api/hop-ban (3 chế độ) &amp; POST /api/trach-nhat (đồng nhất 100% dungThanSynthesis)</td>
              </tr>
              <tr>
                <td>Tốc độ &amp; Giới hạn</td>
                <td>Offline cục bộ, không giới hạn tốc độ</td>
                <td>Stateless HTTPS, 25 req/phút (/api/agent) · 60 req/phút (/api/trach-nhat)</td>
              </tr>
              <tr>
                <td>Tài liệu máy đọc</td>
                <td>server.json · smithery.yaml · glama.json</td>
                <td>/skill.md · /llms.txt · GET/HEAD /api/agent</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="vm-agents-card" aria-labelledby="agents-repos-heading">
        <h2 id="agents-repos-heading" className="vm-agents-h2">
          4. Mã Nguồn Mở AGPL-3.0 &amp; Tài Nguyên Đồng Bộ
        </h2>
        <div className="vm-agents-repo-links">
          <a
            href="https://github.com/sovana-lab/sovana"
            target="_blank"
            rel="noopener noreferrer"
            className="vm-agents-repo-card"
          >
            <strong>sovana-lab/sovana</strong>
            <span>Core Polyglot Engine (TS ↔ Python ↔ Rust lockstep) &amp; sovana-mcp@0.4.0</span>
          </a>
          <a
            href="https://github.com/sovana-lab/vanmenh"
            target="_blank"
            rel="noopener noreferrer"
            className="vm-agents-repo-card"
          >
            <strong>sovana-lab/vanmenh</strong>
            <span>Ứng dụng Web Paper Sanctuary PWA (3 phái Tử Vi, 10 Đại Vận, Hợp Bàn 3 chế độ, Nhật Ký Lục Hào, In A4 PDF), KB 1.683 luật &amp; Khảo giờ sinh 96 câu</span>
          </a>
          <a
            href="https://github.com/sovana-lab/tuvi-master"
            target="_blank"
            rel="noopener noreferrer"
            className="vm-agents-repo-card"
          >
            <strong>sovana-lab/tuvi-master</strong>
            <span>Monorepo cộng đồng, Roadmap V2/V3 &amp; bộ tài liệu DevRel</span>
          </a>
        </div>
      </section>
    </article>
  );
}
