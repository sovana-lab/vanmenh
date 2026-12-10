import { useRef } from 'react';
import { BarChart3, BookOpenCheck, Compass, Scale, ShieldCheck, Sun, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { useDialogA11y } from '../lib/useDialogA11y';

export interface MethodologyPageProps {
  onClose?: () => void;
}

const METHODOLOGY_SECTIONS = [
  {
    id: 'astronomy-calendar',
    index: '01 · THIÊN VĂN & LỊCH PHÁP',
    engineBadge: 'Sovana GeoTime · JPL DE440s',
    title: 'Thiên văn & Lịch pháp (Sovana GeoTime)',
    icon: Sun,
    summary:
      'Tách bạch hoàn toàn giữa Giờ Đồng Hồ dân dụng và Giờ Mặt Trời thật theo tọa độ địa phương, không gộp nhầm múi giờ lịch sử Việt Nam.',
    points: [
      {
        label: 'Giờ Đồng Hồ vs Giờ Mặt Trời thật',
        detail:
          'Hiển thị tường minh hệ giờ đang dùng (civil vs true-solar). Khi độ lệch kinh độ địa phương và Phương trình Thời gian (Equation of Time) làm giờ Mặt Trời thật khác khung canh giờ với đồng hồ, hệ thống báo rõ để người dùng chủ động đối chiếu.',
      },
      {
        label: 'Kinh độ địa phương & Múi giờ lịch sử Việt Nam',
        detail:
          'Tra cứu tọa độ chuẩn đến cấp tỉnh/huyện và đối chiếu đầy đủ các giai đoạn múi giờ lịch sử Việt Nam (gồm Quyết định 121-CP 1967 và các mốc UTC+7 / UTC+8 lịch sử) thay vì mặc định tĩnh UTC+7 cho mọi năm sinh.',
      },
      {
        label: 'Lịch thiên văn JPL DE440s',
        detail:
          'Tính thời điểm Sóc (Sóc Vọng âm lịch) và 24 Tiết Khí theo quỹ đạo thiên văn chính xác chuẩn JPL DE440s, bảo toàn ranh giới Tiết Khí cho Tứ Trụ Bát Tự và tháng nhuận âm lịch.',
      },
    ],
  },
  {
    id: 'bazi-quantitative',
    index: '02 · BÁT TỰ TỬ BÌNH ĐỊNH LƯỢNG',
    engineBadge: 'sovana-east',
    title: 'Bát Tự Tử Bình Định Lượng (sovana-east)',
    icon: Scale,
    summary:
      'Chấm điểm vượng suy Nhật Chủ công khai trên 4 trụ cột cổ điển, ghi nhận đầy đủ Dư Khí / Tiến Khí và vùng biên chuyển tiếp.',
    points: [
      {
        label: 'Đắc Lệnh (kể cả Dư Khí / Tiến Khí Tứ Mộ)',
        detail:
          'Xét sức mạnh Lệnh Tháng theo 12 chi và Tàng Can trong Tứ Mộ (Thìn – Tuất – Sửu – Mùi), bao gồm cả Dư Khí đầu tháng và Tiến Khí giao mùa thay vì chỉ nhìn bản khí thuần.',
      },
      {
        label: 'Đắc Địa (Thông Căn) & Đắc Thế',
        detail:
          'Định lượng rõ gốc rễ Thông Căn tại bản khí, trung khí, dư khí ở 4 địa chi (Đắc Địa) và lực sinh phù từ Thiên Can lộ xuất (Đắc Thế / Đắc Trợ).',
      },
      {
        label: 'Hợp Hóa & Vùng biên 46%–54%',
        detail:
          'Tính tác động của Tam Hội, Tam Hợp, Lục Hợp và Xung Phá lên lực ngũ hành hiệu dụng. Khi điểm Nhật Chủ rơi vào vùng biên 46%–54%, hệ thống gắn cờ cân bằng biên (borderline) để tránh kết luận cực đoan Thân Cường hay Thân Nhược.',
      },
    ],
  },
  {
    id: 'zero-fake-citation',
    index: '03 · KỶ LUẬT TRÍCH DẪN',
    engineBadge: 'Zero-Fake-Citation',
    title: 'Kỷ luật Trích dẫn 0% Bịa đặt (Zero-Fake-Citation)',
    icon: ShieldCheck,
    summary:
      'Mọi mệnh đề học thuật đều phải chứng minh nguồn gốc rõ ràng; tuyệt đối không mượn tên sách cổ cho nội dung biên tập lại.',
    points: [
      {
        label: 'Đã kiểm chứng cổ thư (verified)',
        detail:
          'Chỉ những quy tắc có nguyên văn chữ Hán, bản dịch Việt và vị trí số dòng đối chiếu trực tiếp trong kho văn bản cổ (corpus) mới được gắn nhãn Đã kiểm chứng cổ thư.',
      },
      {
        label: 'Tổng hợp kỹ thuật (editorial_synthesis)',
        detail:
          'Các nhận định suy diễn từ cấu trúc tổ hợp tinh bàn hoặc diễn giải hiện đại được tách riêng dưới nhãn Tổng hợp kỹ thuật và không bao giờ gắn tên sách cổ như Tử Vi Đẩu Số Toàn Thư hay Trích Thiên Tủy.',
      },
      {
        label: 'Khóa chống ảo giác (Deterministic ChartIR)',
        detail:
          'Lớp tổng hợp ngôn ngữ chỉ được phép đọc dữ kiện từ ChartIR tất định và danh sách trích dẫn đã kiểm chứng, không tự an lại sao hay tính lại vượng suy.',
      },
    ],
  },
  {
    id: 'dynamic-rectification',
    index: '04 · KHẢO GIỜ SINH ĐỘNG',
    engineBadge: '12 Lá Số Ứng Viên',
    title: 'Khảo Giờ Sinh Động 12 Lá Số',
    icon: Compass,
    summary:
      'An song song toàn bộ 12 lá số ứng viên theo 12 canh giờ và dùng suy luận Bayes trên 4 trục đối chứng thực chiến.',
    points: [
      {
        label: '4 trục đối chứng thực chiến',
        detail:
          'Mỗi câu hỏi đều gắn trực tiếp với điều kiện tinh bàn thật trên 4 trục: Tính cách & Điểm yếu cốt lõi, Gia cảnh & Lục thân, Hình tướng & Thể chất, và Tiền nghiệm biến cố.',
      },
      {
        label: 'Loại bỏ 100% câu hỏi nhịp sinh học',
        detail:
          'Cổng kiểm định dữ liệu (CI gate) cấm tuyệt đối các câu hỏi giả khoa học về giờ buồn ngủ, giờ học bài hay năng lượng theo buổi (circadian / shichen_in).',
      },
      {
        label: 'Minh bạch đối chứng & Trung thực khi chưa rõ',
        detail:
          'Công khai giải trình từng câu hỏi đã làm tăng/giảm xác suất khung giờ nào (evidenceTrace) và trung thực báo "Chưa đủ dữ liệu tách bạch tuyệt đối" khi tỉ lệ Top 1 / Top 2 thấp hơn 1.5 lần.',
      },
    ],
  },
] as const;

const BENCHMARK_CARDS = [
  {
    id: 'bazi',
    title: 'Bát Tự Tử Bình (116 ca cổ thư)',
    badge: 'Sovana v0.7.0',
    headline: '94.23% (49/52)',
    headlineLabel: 'Cách cục đặc biệt (Tòng Tài / Tòng Sát / Tòng Nhi / Tòng Vượng / Chuyên Vượng)',
    metrics: [
      'Tòng Nhi 100% (11/11) · Tòng Vượng 100% (7/7) · Chuyên Vượng 100% (12/12).',
      '91 ca có nhãn rõ (non-borderline): 93.41% không đảo chiều (85/91) · 85.71% khớp chính xác (78/91).',
      'Minh bạch ghi nhận các ca tranh cãi / vùng biên (4400..5400 bps) và 3 ca đảo chiều rõ rệt trên toàn bộ 116 ca (hiệu dụng chung 70.69%).',
    ],
  },
  {
    id: 'rectification',
    title: 'Khảo Giờ Sinh Động 12 Lá Số (56 hồ sơ thật + 10% nhiễu "Không rõ")',
    badge: '12 Canh Giờ',
    headline: '100% (56/56)',
    headlineLabel: 'Top-1: 100% (56/56) · Top-2: 100% (56/56)',
    metrics: [
      'Trung bình 3.30 câu hỏi · 0 ca chưa đủ tách bạch (mức nhiễu thực tế 10.27% "Không rõ").',
      'Giữ vững 9/9 ca Mệnh Vô Chính Diệu đạt Top-1.',
      '0% câu hỏi nhịp sinh học (shichen_in) — thuần đối chứng 4 trục tinh bàn.',
    ],
  },
  {
    id: 'kb',
    title: 'Kho Tri Thức & Trích Dẫn (Zero-Fake-Citation CI Gate)',
    badge: '0 Trích Dẫn Giả',
    headline: '1,069 verified',
    headlineLabel: '34 tác phẩm cổ thư (8.18 triệu ký tự) · 1,723 quy tắc xác định',
    metrics: [
      '1,069 trích dẫn verified có nguyên văn + số dòng thật (0 trích dẫn giả, 0 editorial_synthesis Bát Tự còn tồn).',
      'Phủ đủ 40/40 tổ hợp Tứ Hóa Tam Hợp Phái (Toàn Thư + Clean-Room Trung Châu Phái & Nam Phái).',
      'Phủ đủ 120/120 Điều Hậu Cùng Thông Bảo Giám.',
    ],
  },
] as const;

export function MethodologyPage({ onClose }: MethodologyPageProps) {
  return (
    <article
      className="vm-workspace-column"
      aria-labelledby="methodology-page-heading"
      data-testid="methodology-page"
      style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
    >
      <header className="vm-card">
        <div className="vm-card-header" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 0', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span className="vm-section-index">CHUẨN MỰC HỌC THUẬT · SOVANA LAB</span>
              <span className="vm-badge vm-badge-vermilion">0% Bịa đặt trích dẫn</span>
              <span className="vm-badge vm-badge-gold">Tất định &amp; Kiểm chứng được</span>
            </div>
            <h2
              id="methodology-page-heading"
              className="vm-section-title"
              style={{ marginTop: '0.35rem', fontSize: '1.35rem' }}
            >
              Phương pháp luận &amp; Kiểm chứng Học thuật
            </h2>
            <p className="vm-subtitle" style={{ marginTop: '0.3rem', maxWidth: '68ch' }}>
              Tài liệu công khai cơ sở thiên văn, mô hình định lượng Bát Tự, kỷ luật trích dẫn cổ thư và thuật toán
              Khảo Giờ Sinh động 12 lá số mà hệ thống Vận Mệnh đang vận hành.
            </p>
          </div>

          {onClose && (
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0 }}
              aria-label="Đóng Phương pháp luận & Kiểm chứng Học thuật"
              onClick={onClose}
            >
              <X size={16} strokeWidth={1.6} aria-hidden="true" />
              <span>Đóng</span>
            </button>
          )}
        </div>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '1rem',
        }}
      >
        {METHODOLOGY_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.id}
              className="vm-card"
              aria-labelledby={`methodology-sec-${sec.id}`}
              data-testid={`methodology-section-${sec.id}`}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
            >
              <div className="vm-card-header" style={{ marginBottom: 0 }}>
                <div style={{ minWidth: 0 }}>
                  <span className="vm-section-index">{sec.index}</span>
                  <h3
                    id={`methodology-sec-${sec.id}`}
                    className="vm-section-title"
                    style={{
                      marginTop: '0.2rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontSize: '1.05rem',
                    }}
                  >
                    <Icon size={17} strokeWidth={1.6} aria-hidden="true" style={{ color: 'var(--vermilion-anchor)', flexShrink: 0 }} />
                    <span>{sec.title}</span>
                  </h3>
                </div>
                <span className="vm-badge mono" style={{ fontSize: '0.72rem', flexShrink: 0 }}>
                  {sec.engineBadge}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                {sec.summary}
              </p>

              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                {sec.points.map((pt) => (
                  <li
                    key={pt.label}
                    style={{
                      padding: '0.6rem 0.72rem',
                      borderRadius: 'var(--radius-xs)',
                      border: '1px solid var(--border-fine)',
                      background: 'var(--bg-surface)',
                      fontSize: '0.84rem',
                      lineHeight: 1.55,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: 'var(--ink-deep)', marginBottom: '0.2rem' }}>
                      {pt.label}
                    </div>
                    <div style={{ color: 'var(--ink-secondary)' }}>{pt.detail}</div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section
        className="vm-card"
        aria-labelledby="methodology-benchmark-heading"
        data-testid="methodology-benchmark-scoreboard"
        style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
      >
        <div className="vm-card-header" style={{ marginBottom: 0, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <span className="vm-section-index">05 · KIỂM ĐỊNH THỰC NGHIỆM</span>
            <h3
              id="methodology-benchmark-heading"
              className="vm-section-title"
              style={{
                marginTop: '0.2rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '1.1rem',
              }}
            >
              <BarChart3
                size={18}
                strokeWidth={1.6}
                aria-hidden="true"
                style={{ color: 'var(--vermilion-anchor)', flexShrink: 0 }}
              />
              <span>Bảng Điểm Kiểm Định Thực Nghiệm (172 Ca Cổ Thư &amp; Thực Tế)</span>
            </h3>
            <p className="vm-subtitle" style={{ marginTop: '0.25rem', maxWidth: '72ch' }}>
              Số liệu công bố nguyên văn từ bộ kiểm định tự động trên 116 ca Bát Tự cổ thư và 56 hồ sơ Khảo Giờ Sinh
              thực tế, ghi nhận trung thực cả các ca tranh cãi và vùng biên.
            </p>
          </div>
          <span className="vm-badge vm-badge-gold mono" style={{ fontSize: '0.72rem', flexShrink: 0 }}>
            Sovana v0.7.0
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
            gap: '0.75rem',
          }}
        >
          {BENCHMARK_CARDS.map((card) => (
            <div
              key={card.id}
              data-testid={`benchmark-card-${card.id}`}
              style={{
                padding: '0.8rem 0.9rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-fine)',
                background: 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.45rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-deep)', lineHeight: 1.4 }}>
                  {card.title}
                </h4>
                <span className="vm-badge mono" style={{ fontSize: '0.7rem', flexShrink: 0 }}>
                  {card.badge}
                </span>
              </div>

              <div
                style={{
                  padding: '0.5rem 0.65rem',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-fine)',
                  background: 'var(--bg-elevated, var(--bg-canvas))',
                }}
              >
                <div
                  className="mono"
                  style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--vermilion-anchor)', lineHeight: 1.25 }}
                >
                  {card.headline}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginTop: '0.2rem', lineHeight: 1.45 }}>
                  {card.headlineLabel}
                </div>
              </div>

              <ul
                style={{
                  margin: 0,
                  paddingLeft: '1.05rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                  fontSize: '0.82rem',
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.5,
                }}
              >
                {card.metrics.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="vm-callout" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
        <BookOpenCheck size={18} strokeWidth={1.6} aria-hidden="true" style={{ color: 'var(--vermilion-anchor)', flexShrink: 0, marginTop: '0.15rem' }} />
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
          Toàn bộ lõi tính toán thiên văn, an sao Tử Vi, chấm điểm vượng suy Bát Tự và bộ kiểm thử lockstep được mở
          nguồn minh bạch dưới giấy phép <strong>AGPL-3.0</strong> tại hệ sinh thái <strong>Sovana Lab</strong> để giới
          nghiên cứu có thể tự kiểm chứng độc lập.
        </p>
      </div>
    </article>
  );
}

export interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MethodologyModal({ isOpen, onClose }: MethodologyModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogA11y(isOpen, onClose, dialogRef);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="methodology-page-heading"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 110,
            background: 'var(--backdrop-scrim)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            overflowY: 'auto',
          }}
          onClick={onClose}
        >
          <m.div
            className="vm-modal-sheet"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{
              maxWidth: '960px',
              width: '100%',
              maxHeight: '90dvh',
              overflowY: 'auto',
              padding: '1rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <MethodologyPage onClose={onClose} />
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export default MethodologyPage;
