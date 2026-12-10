import { useState } from 'react';
import { ArrowLeft, Check, Copy, ExternalLink, Terminal } from 'lucide-react';
import { copyTextWithFallback } from '../lib/clipboard';
import { cn } from '../lib/cn';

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
    label: 'Cursor',
    filePath: '.cursor/mcp.json',
    note: 'Đặt ở thư mục gốc workspace hoặc ~/.cursor/mcp.json để Cursor Agent tự nhận 14 công cụ SOVANA (10 Đông Phương + 4 Tây Phương JPL DE440s).',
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
    label: 'VS Code',
    filePath: '.vscode/mcp.json',
    note: 'Hỗ trợ VS Code Copilot Agent Mode với chuẩn stdio MCP 2025-03-26.',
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
    filePath: 'mcp_config.json (hoặc chạy trực tiếp)',
    note: 'Chạy zero-install bằng Node.js >= 22, không cần API key, không phụ thuộc gói bên thứ ba.',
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
    scope: 'Hợp Bàn 3 chế độ v0.7.0',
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
    desc: 'Lưu trữ hồ sơ & sự kiện nghiệm lý cục bộ (chỉ bật khi khai báo SOVANA_DOSSIER_DIR; giới hạn 256 KB, atomic write, tắt mặc định; đồng bộ cả Node & Native Rust MCP).',
  },
  {
    name: 'cast_western_natal',
    scope: 'Tây Phương JPL DE440s',
    desc: 'Lập bản đồ sao phương Tây chính xác < 0.37″ qua SVNEPH02 JPL DE440s (19 hành tinh/tiểu hành tinh, Tropical & 5 Sidereal, 9 hệ cung + Polar Fallback >= 66.55°, Hellenistic Dignities & 4 Lots).',
  },
  {
    name: 'compute_transits',
    scope: 'Vận hạn Transits',
    desc: 'Tính góc chiếu hành tinh lưu động (Transits) đối chiếu bản đồ gốc theo thời gian thực qua lõi Rust/WASM SVNEPH02.',
  },
  {
    name: 'compute_synastry',
    scope: 'Hợp Bàn Tây Phương',
    desc: 'Đối chiếu tương hợp 2 bản đồ sao phương Tây (inter-aspects, house overlays & composite midpoints) kèm mã băm RFC 8785 SHA-256.',
  },
  {
    name: 'compute_profections',
    scope: 'Annual Profections',
    desc: 'Tính Chủ Tinh Lưu Niên (Lord of the Year) và cung kích hoạt theo tuổi trong chiêm tinh cổ điển Hellenistic.',
  },
];

const REMOTE_MCP_URL = 'https://vanmenh-tuvi.vercel.app/api/mcp';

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
    <article
      className="mx-auto flex w-full max-w-[920px] flex-col gap-5 px-3 py-4 sm:px-5"
      aria-labelledby="agents-guide-heading"
    >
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
          {['/api/mcp', '/skill.md', '/llms.txt', '/api/agent'].map((href) => (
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
          ))}
        </div>
      </div>

      {/* Hero Header */}
      <section className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <span className="inline-block rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--astral-gold-ink)]">
          AGPL-3.0 Open Source · Zero Auth · RFC 8785 SHA-256 · sovana@0.7.0 (Rust/WASM + 14 MCP Tools)
        </span>
        <h1
          id="agents-guide-heading"
          className="mt-3 mb-2 font-display text-2xl font-bold tracking-tight text-[var(--ink-deep)] sm:text-3xl"
        >
          Hướng Dẫn Kết Nối Cho AI Agents &amp; MCP
        </h1>

        {/* Instant 1-Click Remote MCP URL (ChatGPT Free/Plus, Claude Web, Cursor, VS Code, Gemini) */}
        <div
          data-testid="remote-mcp-connect-card"
          className="mt-4 rounded-xl border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)]/50 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="m-0 text-xs font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
                KẾT NỐI NHANH KHÔNG CẦN CÀI NODE.JS · REMOTE MCP URL (AUTH: NONE)
              </p>
              <p className="mt-1 mb-0 text-[13px] text-[var(--ink-secondary)]">
                Chỉ cần dán 1 đường link duy nhất dưới đây vào ChatGPT (kể cả gói Free), Claude.ai Web, Cursor, VS Code hoặc Gemini — không cần mở terminal hay chạy <code className="mono">npx</code>.
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code
              data-testid="remote-mcp-url-value"
              className="mono flex-1 min-w-[240px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--ink-deep)] select-all"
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
              href="https://chatgpt.com/plugins"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleCopy('chatgpt-mcp', REMOTE_MCP_URL)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-recessed)]"
            >
              <span>Mở ChatGPT Plugins (đã chép sẵn URL)</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a
              href="https://claude.ai/settings/connectors"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleCopy('claude-mcp', REMOTE_MCP_URL)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-recessed)]"
            >
              <span>Mở Claude Web Connectors</span>
              <ExternalLink size={13} aria-hidden="true" />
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              {copiedKey === 'gemini-mcp' ? <Check size={13} aria-hidden="true" /> : <Terminal size={13} aria-hidden="true" />}
              <span>{copiedKey === 'gemini-mcp' ? 'Đã chép lệnh Gemini CLI!' : 'Kết nối Gemini CLI (1 lệnh)'}</span>
            </button>
            <a
              href={buildCursorInstallDeeplink()}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-recessed)]"
            >
              <span>Cài 1-click vào Cursor</span>
            </a>
            <a
              href={buildVsCodeInstallDeeplink()}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:bg-[var(--bg-recessed)]"
            >
              <span>Cài 1-click vào VS Code</span>
            </a>
          </div>

          <p className="mt-2.5 mb-0 text-[11.5px] text-[var(--ink-muted)]">
            Trong ChatGPT: bấm <strong>Add → Custom MCP server</strong> → dán URL trên vào <strong>Server URL</strong> → mục Authentication chọn <strong>No authentication</strong> → tích đồng ý → <strong>Create as a plugin</strong>.
          </p>
        </div>
        <p className="m-0 max-w-[68ch] text-[15px] leading-relaxed text-[var(--ink-secondary)]">
          LLM không thể tự tính chính xác lịch Âm–Dương Việt Nam, giờ Mặt Trời thật hay an 105+9 sao Tử Vi (104+9 ở Bắc Phái Phi Tinh).
          Kết nối trực tiếp <strong className="text-[var(--ink-deep)]">SOVANA MCP</strong> (
          <code className="font-code text-[13px]">npx -y sovana-mcp</code>) hoặc gọi{' '}
          <strong className="text-[var(--ink-deep)]">HTTP Oracle</strong> (
          <code className="font-code text-[13px]">/api/agent</code>,{' '}
          <code className="font-code text-[13px]">/api/west/*</code> &amp;{' '}
          <code className="font-code text-[13px]">POST /api/trach-nhat</code>) để nhận kết quả tất định,
          đồng nhất 100% trên lõi v0.7.0 (hỗ trợ cả Giờ Đồng Hồ lẫn Giờ Mặt Trời thật + JPL DE440s) và kiểm chứng bằng mã băm SHA-256.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-sm text-[var(--ink-deep)]">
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
      </section>

      {/* Section 1: Client Configs */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 sm:p-6"
        aria-labelledby="agents-mcp-setup"
      >
        <h2 id="agents-mcp-setup" className="m-0 text-lg font-bold text-[var(--ink-deep)]">
          1. Cài đặt Local Stdio MCP (Khuyên dùng — Đầy đủ tính năng v0.7.0 · 14 Công Cụ)
        </h2>
        <p className="mt-1.5 mb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Chạy trực tiếp trên máy người dùng (0 giới hạn tốc độ, hỗ trợ đủ 3 phái Tử Vi gồm Bắc Phái Phi Tinh, Hợp Bàn 3 chế độ, Bát Tự 10 Đại Vận, Lục Hào Tăng San Bốc Dịch và Trạch Nhật Chọn Ngày Tốt đồng nhất 100% với bản Web).
        </p>

        <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Chọn ứng dụng AI Agent">
          {MCP_CLIENTS.map((client) => {
            const active = activeClient === client.id;
            return (
              <button
                key={client.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveClient(client.id)}
                style={{ minHeight: '44px' }}
                className={cn(
                  'inline-flex min-h-[44px] items-center rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-[var(--vermilion-anchor)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:border-[var(--border-strong)]',
                )}
              >
                {client.label}
              </button>
            );
          })}
        </div>

        <div
          className="overflow-hidden rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)]"
          role="tabpanel"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] px-3.5 py-2">
            <span className="font-code text-xs font-medium text-[var(--ink-secondary)]">
              {selectedClient.filePath}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy(`client-${selectedClient.id}`, selectedClient.snippet)}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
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
            className="vm-code-block m-0 overflow-x-auto p-3.5 font-code text-[12.5px] leading-relaxed text-[var(--ink-deep)]"
            tabIndex={0}
            role="region"
            aria-label={`Cấu hình MCP JSON cho ${selectedClient.label}`}
          >
            <code>{selectedClient.snippet}</code>
          </pre>
          <p className="m-0 border-t border-[var(--border-fine)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
            {selectedClient.note}
          </p>
        </div>
      </section>

      {/* Section 2: 10 MCP Tools */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 sm:p-6"
        aria-labelledby="agents-tools-heading"
      >
        <h2 id="agents-tools-heading" className="mb-4 mt-0 text-lg font-bold text-[var(--ink-deep)]">
          2. 14 Công Cụ Tất Định Trong sovana-mcp v0.7.0 (10 Đông Phương + 4 Tây Phương)
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {MCP_TOOLS.map((tool) => (
            <div
              key={tool.name}
              className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="font-code text-[13px] font-bold text-[var(--vermilion-ink)]">{tool.name}</code>
                <span className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                  {tool.scope}
                </span>
              </div>
              <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{tool.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: HTTP Oracle */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 sm:p-6"
        aria-labelledby="agents-http-heading"
      >
        <h2 id="agents-http-heading" className="m-0 text-lg font-bold text-[var(--ink-deep)]">
          3. Gọi Trực Tiếp HTTP Oracle (/api/agent &amp; /api/trach-nhat — Không Cần Cài Đặt)
        </h2>
        <p className="mt-1.5 mb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Phù hợp cho agent trên nền web, bot tự động hoặc tác vụ nhanh không cần cài Node.js cục bộ (miễn phí, không cần API key, hỗ trợ <code>GET</code>/<code>HEAD</code>/<code>POST /api/agent</code> 25 req/phút/IP và <code>POST /api/trach-nhat</code> 60 req/phút/IP, JSON &amp; Markdown).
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

        <div
          className="vm-agents-table-wrap mt-4 overflow-x-auto rounded-lg border border-[var(--border-fine)]"
          tabIndex={0}
          role="region"
          aria-label="Bảng so sánh Local Stdio MCP và Hosted HTTP API"
        >
          <table className="w-full border-collapse text-left text-xs sm:text-[13.5px]">
            <thead>
              <tr className="border-b border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]">
                <th className="p-3 font-bold">Tiêu chí</th>
                <th className="p-3 font-bold">Local Stdio MCP (sovana-mcp v0.7.0 · Rust/Node)</th>
                <th className="p-3 font-bold">Hosted HTTP (/api/agent, /api/west/*, /api/hop-ban &amp; /api/trach-nhat)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-fine)] text-[var(--ink-secondary)]">
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Trường phái Tử Vi &amp; Tây Phương</td>
                <td className="p-3">nam-phai, toan-thu, bac-phai-phi-tinh, both, all + 4 công cụ Tây Phương JPL DE440s (19 hành tinh)</td>
                <td className="p-3">nam-phai, toan-thu, bac-phai-phi-tinh + /api/west/{'{natal,transits,synastry}'} chạy Rust WASM SVNEPH02_JPL_DE440S (đồng nhất v0.7.0)</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Hợp Bàn, Bát Tự, Lục Hào &amp; Trạch Nhật</td>
                <td className="p-3">Hợp Bàn 3 chế độ (HON_NHAN/HOP_TAC/CHA_ME_CON_CAI), 10 Đại Vận, Điều Hậu, phiBlocksPhuc &amp; find_auspicious_dates</td>
                <td className="p-3">/api/agent (KB 1.683 luật + synastry 3 chế độ), POST /api/hop-ban (nội bộ cùng nguồn) &amp; POST /api/trach-nhat (đồng nhất 100% dungThanSynthesis)</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Tốc độ &amp; Giới hạn</td>
                <td className="p-3">Offline cục bộ, không giới hạn tốc độ</td>
                <td className="p-3">Stateless HTTPS, 25 req/phút (/api/agent) · 60 req/phút (/api/trach-nhat)</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[var(--ink-deep)]">Tài liệu máy đọc</td>
                <td className="p-3">server.json · smithery.yaml · glama.json</td>
                <td className="p-3">/skill.md · /llms.txt · GET/HEAD /api/agent</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Open-Core Links */}
      <section
        className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 sm:p-6"
        aria-labelledby="agents-repos-heading"
      >
        <h2 id="agents-repos-heading" className="mb-4 mt-0 text-lg font-bold text-[var(--ink-deep)]">
          4. Lõi Mã Nguồn Mở AGPL-3.0 &amp; Tài Nguyên Đồng Bộ
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <a
            href="https://github.com/sovana-lab/sovana"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 no-underline transition-colors hover:border-[var(--border-strong)]"
          >
            <strong className="text-sm text-[var(--ink-deep)]">sovana-lab/sovana</strong>
            <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Core Polyglot Engine (Rust + WASM + TS + Python lockstep) &amp; sovana-mcp v0.7.0 (14 tools · AGPL-3.0)
            </span>
          </a>
          <a
            href="https://github.com/sovana-lab/sovana/discussions"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 no-underline transition-colors hover:border-[var(--border-strong)]"
          >
            <strong className="text-sm text-[var(--ink-deep)]">SOVANA × VẬN MỆNH Discussions</strong>
            <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Cộng đồng góp ý, hỏi đáp MCP &amp; đối chiếu lá số trên GitHub Discussions
            </span>
          </a>
          <a
            href="https://vanmenh-tuvi.vercel.app/skill.md"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 no-underline transition-colors hover:border-[var(--border-strong)]"
          >
            <strong className="text-sm text-[var(--ink-deep)]">/skill.md &amp; /api/agent</strong>
            <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Đặc tả HTTP Oracle phi trạng thái, schema Trạch Nhật &amp; Hợp Bàn cho AI Agents
            </span>
          </a>
        </div>
      </section>
    </article>
  );
}
