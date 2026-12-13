import { useRef } from 'react';
import { BookOpenCheck, Compass, Scale, ShieldCheck, Sun, X } from 'lucide-react';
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
    engineBadge: 'Nguồn tham khảo',
    title: 'Cách đọc trích dẫn',
    icon: ShieldCheck,
    summary: 'Bạn có thể phân biệt nội dung có nguồn cổ thư với lời diễn giải của nhóm biên soạn.',
    points: [
      {
        label: 'Đã kiểm chứng cổ thư',
        detail: 'Đối chiếu trích dẫn với nguyên văn, bản dịch và vị trí trong sách. Việc tìm được nguồn chưa chứng minh lời luận đúng với từng người.',
      },
      {
        label: 'Tổng hợp kỹ thuật',
        detail: 'Đây là cách nhóm biên soạn diễn giải các dấu hiệu trên lá số. Hãy đọc như một góc nhìn tham khảo.',
      },
    ],
  },
  {
    id: 'dynamic-rectification',
    index: '04 · KHẢO GIỜ SINH',
    engineBadge: '12 khung giờ',
    title: 'Đối chiếu 12 lá số',
    icon: Compass,
    summary: 'Khi bạn chưa biết giờ sinh, hệ thống so sánh các khung giờ dựa trên câu trả lời của bạn.',
    points: [
      {
        label: 'Cách đối chiếu',
        detail: 'Các câu hỏi gợi lại tính cách, gia đình, sức khỏe và những sự kiện bạn còn nhớ. Bạn có thể bỏ qua điều mình không chắc.',
      },
      {
        label: 'Giới hạn của kết quả',
        detail: 'Khung giờ phù hợp nhất chỉ là ước tính. Nếu có thể, hãy đối chiếu với giấy tờ hoặc hỏi lại người thân.',
      },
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
              <span className="vm-badge vm-badge-vermilion">Có nguồn đối chiếu</span>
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
              khảo giờ sinh qua 12 lá số mà hệ thống Vận Mệnh đang vận hành.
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
            <span className="vm-section-index">05 · GIỚI HẠN KIỂM THỬ</span>
            <h3 className="vm-section-title">Kết quả kiểm thử nội bộ cho biết điều gì?</h3>
            <p className="vm-subtitle">
              Các bài kiểm thử đối chiếu kết quả tính toán với đáp án có sẵn trong bộ mẫu.
              Chúng không đo độ chính xác khi dự đoán cuộc sống hay xác nhận giờ sinh của bạn.
            </p>
          </div>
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
