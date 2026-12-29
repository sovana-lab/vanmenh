import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Compass, GitBranch, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/cn';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import { sacredAudio } from '../../lib/sacredAudio';
import type { ZiweiSchoolId } from '../../types/viewModels';

export interface ThreeSchoolsShowcaseProps {
  className?: string;
}

interface SchoolShowcaseTab {
  readonly id: ZiweiSchoolId;
  readonly tabLabelVi: string;
  readonly shortTabVi: string;
  readonly lineageVi: string;
  readonly starScopeBadgeVi: string;
  readonly lensLabelVi: string;
  readonly lensSummaryVi: string;
  readonly tuHoaDistinctionVi: string;
  readonly samplePlainVi: string;
  readonly excludedLineVi: string;
}

const SCHOOL_TABS: readonly SchoolShowcaseTab[] = [
  {
    id: 'nam-phai',
    tabLabelVi: 'Nam Phái (Tân Biên)',
    shortTabVi: 'Nam Phái',
    lineageVi: 'Vân Đằng Thái Thứ Lang · Tử Vi Đẩu Số Tân Biên (1956)',
    starScopeBadgeVi: '14 Chính tinh + ~100 phụ tinh · 5 bậc Miếu–Vượng–Đắc–Bình–Hãm',
    lensLabelVi: 'Vòng Thái Tuế & Tuần–Triệt',
    lensSummaryVi:
      'Đọc tinh hệ tổng hợp trên nền Bản Mệnh – Cục, 4 thế cục Vòng Thái Tuế (Tuế–Hổ–Phù, Tang–Tuế–Điếu, Đào–Không–Sát, Âm–Long–Trực) cùng lực chặn–mở của Tuần Trung và Triệt Lộ.',
    tuHoaDistinctionVi:
      'Can Canh theo Tân Biên gốc là Nhật–Vũ–Âm–Đồng; Can Nhâm là Lương–Tử–Tả–Vũ (khác với bản Toàn Thư dùng Thiên Phủ Hóa Khoa).',
    samplePlainVi:
      'Với mẫu Canh Ngọ · Mệnh Dần: Vòng Tuế–Hổ–Phù cho khí chất trọng nguyên tắc và tự chủ; Thiên Đồng – Thiên Lương nhập miếu giúp bền bỉ giải quyết vấn đề, chỉ cần lưu ý nhịp Tuần/Triệt ở tiền vận để không nóng vội.',
    excludedLineVi: 'Không pha Phi Hóa cung can, Tự Hóa → / ← hay ký hiệu A/B/C/D của Bắc Phái.',
  },
  {
    id: 'toan-thu',
    tabLabelVi: 'Toàn Thư (Cổ Điển)',
    shortTabVi: 'Toàn Thư',
    lineageVi: 'Trần Đoàn · La Hồng Tiên · Tử Vi Đẩu Số Toàn Thư (1550)',
    starScopeBadgeVi: '14 Chính tinh + Lục Cát / Tứ Sát · 16 Cổ Cách Cục & Phú Cổ',
    lensLabelVi: 'Định Cách Cục & Phú Cổ Hán–Việt',
    lensSummaryVi:
      'Tuân thủ phép "Tiên minh cách cục, thứ khán chúng tinh": xét lá số có nhập Cổ Cách Cục (như Cơ Nguyệt Đồng Lương, Phủ Tướng Triều Viên...) và kiểm tra kỹ điều kiện phá cách trước khi luận sao lẻ.',
    tuHoaDistinctionVi:
      'Nguyên bản Toàn Thư (Q.2) an Can Nhâm là Thiên Phủ Hóa Khoa (Lương–Tử–Phủ–Vũ); Can Canh có dị bản Thái Âm hoặc Thiên Phủ Hóa Khoa — mọi dị bản đều ghi chú minh bạch.',
    samplePlainVi:
      'Với mẫu Canh Ngọ · Mệnh Dần: định khung Cơ Nguyệt Đồng Lương tại Dần, sau đó kiểm tra Sát–Kỵ chiếu phá và đối chiếu nguyên văn Phú Cổ để dịch sang lời khuyên thực tế, không phán định mệnh.',
    excludedLineVi: 'Không trộn 4 thế cục Vòng Thái Tuế Việt Nam hay kỹ thuật Phi Tinh Bắc Phái.',
  },
  {
    id: 'bac-phai-phi-tinh',
    tabLabelVi: 'Bắc Phái (Phi Tinh)',
    shortTabVi: 'Bắc Phái',
    lineageVi: 'Khâm Thiên Môn · Lương Nhược Du · Phi Tinh Tứ Hóa',
    starScopeBadgeVi: 'Thuần 18 tinh diệu · Không tạp tinh · Không Miếu–Hãm · Không Tuần–Triệt',
    lensLabelVi: 'Sinh Niên A/B/C/D · Phi Hóa & Tự Hóa → / ←',
    lensSummaryVi:
      'Lấy Cung vị làm Thể, Tứ Hóa làm Dụng: truy nhân quả bằng Sinh Niên A/B/C/D từ Lai Nhân Cung, Cung Can Phi Hóa giữa Ngã Cung và Tha Cung, cùng Tự Hóa Ly tâm (→) / Hướng tâm (←).',
    tuHoaDistinctionVi:
      'Bắc Phái thống nhất bảng 10 Can Tứ Hóa (Canh: Dương–Vũ–Âm–Đồng; Nhâm: Lương–Tử–Tả–Vũ) và dùng thuần 14 Chính tinh + Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc.',
    samplePlainVi:
      'Với mẫu Canh Ngọ · Mệnh Dần: không xét độ sáng Miếu/Hãm hay Tuần–Triệt mà lần thẳng đường bay Tứ Hóa từ Mệnh, Tài, Quan sang Ngã Cung / Tha Cung để thấy nguồn lực tụ về đâu và dễ tán ở đâu.',
    excludedLineVi: 'Tuyệt đối bỏ tạp tinh, Lục Sát, Vòng Thái Tuế, Tràng Sinh, Miếu–Hãm và Tuần–Triệt.',
  },
];

const BAC_PHAI_DEMO_ABCD = [
  { code: 'A', label: 'Lộc', star: 'Thái Dương', palace: 'Quan Lộc', cls: 'vm-si-loc' },
  { code: 'B', label: 'Quyền', star: 'Vũ Khúc', palace: 'Tài Bạch', cls: 'vm-si-quyen' },
  { code: 'C', label: 'Khoa', star: 'Thái Âm', palace: 'Phúc Đức', cls: 'vm-si-khoa' },
  { code: 'D', label: 'Kỵ', star: 'Thiên Đồng', palace: 'Mệnh', cls: 'vm-si-ky' },
] as const;

export function ThreeSchoolsShowcase({ className }: ThreeSchoolsShowcaseProps = {}) {
  const [activeSchool, setActiveSchool] = useState<ZiweiSchoolId>('nam-phai');

  useEffect(() => {
    if (activeSchool === 'toan-thu') {
      void ensureClassicalCjkFont();
    }
  }, [activeSchool]);

  const current = SCHOOL_TABS.find((t) => t.id === activeSchool) ?? SCHOOL_TABS[0]!;

  const handleSelectSchool = (id: ZiweiSchoolId) => {
    if (id === activeSchool) return;
    sacredAudio.playPaperTurn();
    setActiveSchool(id);
  };

  return (
    <section
      aria-labelledby="three-schools-showcase-heading"
      data-testid="three-schools-showcase"
      className={cn(
        'mx-auto w-full max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10 text-[var(--ink-deep)] [overflow-wrap:anywhere]',
        className,
      )}
    >
      <div className="rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-6 md:p-7 space-y-5">
        {/* Header */}
        <div className="space-y-2">
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
            BA HỆ PHÁI ĐỘC LẬP · KHÔNG PHA TẠP
          </p>
          <h2
            id="three-schools-showcase-heading"
            className="m-0 font-display text-[22px] sm:text-[26px] font-bold leading-[1.3] tracking-[-0.015em] text-[var(--ink-deep)]"
          >
            Một lá số, ba hệ quy chiếu học thuật tách bạch
          </h2>
          <p className="m-0 max-w-[64ch] text-[15px] sm:text-[16px] leading-[1.7] text-[var(--ink-secondary)]">
            Mỗi hệ phái Tử Vi có bảng Tứ Hóa, hệ sao và logic luận giải riêng. Chọn từng thẻ dưới đây
            để xem sự khác biệt trên cùng một cấu hình mẫu (Tuổi Canh Ngọ · Mệnh tại Dần).
          </p>
        </div>

        {/* 3-Tab Switcher (>= 44x44px touch targets, zero overflow at 360px) */}
        <div
          role="tablist"
          aria-label="Chọn hệ phái Tử Vi minh họa"
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {SCHOOL_TABS.map((tab, idx) => {
            const isSelected = tab.id === activeSchool;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`showcase-tab-${tab.id}`}
                data-testid={`showcase-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`showcase-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => handleSelectSchool(tab.id)}
                onKeyDown={(e) => {
                  let nextIdx: number | null = null;
                  if (e.key === 'ArrowRight') nextIdx = (idx + 1) % SCHOOL_TABS.length;
                  else if (e.key === 'ArrowLeft')
                    nextIdx = (idx - 1 + SCHOOL_TABS.length) % SCHOOL_TABS.length;
                  else if (e.key === 'Home') nextIdx = 0;
                  else if (e.key === 'End') nextIdx = SCHOOL_TABS.length - 1;
                  if (nextIdx !== null) {
                    e.preventDefault();
                    const nextTab = SCHOOL_TABS[nextIdx]!;
                    handleSelectSchool(nextTab.id);
                    document
                      .getElementById(`showcase-tab-${nextTab.id}`)
                      ?.focus();
                  }
                }}
                className={cn(
                  'min-h-[46px] min-w-[44px] w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]',
                  isSelected
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--ink-deep)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold leading-snug">{tab.tabLabelVi}</span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-[var(--vermilion-anchor)]"
                    />
                  )}
                </span>
                <span className="mt-0.5 block text-[12px] leading-snug text-[var(--ink-muted)]">
                  {tab.lensLabelVi}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Panel */}
        <div
          role="tabpanel"
          id={`showcase-panel-${current.id}`}
          aria-labelledby={`showcase-tab-${current.id}`}
          data-testid={`showcase-panel-${current.id}`}
          className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-4 transition-opacity duration-150 motion-reduce:transition-none"
        >
          {/* Lineage + Star Scope Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] pb-3">
            <div className="min-w-0 space-y-0.5">
              <p className="m-0 text-[15px] font-semibold text-[var(--ink-deep)]">
                {current.tabLabelVi}
              </p>
              <p className="m-0 text-[13px] text-[var(--ink-muted)]">{current.lineageVi}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2.5 py-1 text-[12px] font-semibold text-[var(--astral-gold-ink)]">
              <Compass size={13} aria-hidden="true" className="shrink-0" />
              <span>{current.starScopeBadgeVi}</span>
            </span>
          </div>

          {/* 2-Column Analytical Breakdown */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3.5 space-y-1.5">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
                Lăng kính trọng tâm
              </p>
              <p className="m-0 text-[14px] font-semibold text-[var(--ink-deep)]">
                {current.lensLabelVi}
              </p>
              <p className="m-0 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                {current.lensSummaryVi}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3.5 space-y-1.5">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--vermilion-ink)]">
                Khác biệt Tứ Hóa (Canh / Nhâm)
              </p>
              <p className="m-0 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                {current.tuHoaDistinctionVi}
              </p>
            </div>
          </div>

          {/* School-Specific Authentic Sample Snippet */}
          <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
              {current.id === 'toan-thu' ? (
                <BookOpen size={14} aria-hidden="true" />
              ) : current.id === 'bac-phai-phi-tinh' ? (
                <GitBranch size={14} aria-hidden="true" />
              ) : (
                <Compass size={14} aria-hidden="true" />
              )}
              <span>Ví dụ cách đọc trên mẫu Canh Ngọ · Mệnh Dần</span>
            </div>

            <p className="m-0 text-[14.5px] leading-[1.7] text-[var(--ink-deep)]">
              {current.samplePlainVi}
            </p>

            {/* Nam Phái visual cue */}
            {current.id === 'nam-phai' && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                <span className="rounded-md border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12.5px] font-medium text-[var(--ink-deep)]">
                  Vòng Thái Tuế: Tuế – Hổ – Phù
                </span>
                <span className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12.5px] font-medium text-[var(--ink-secondary)]">
                  Đồng – Lương Miếu địa · Xét Tuần / Triệt
                </span>
              </div>
            )}

            {/* Toàn Thư authentic Hán-tự / Hán-Việt Phú snippet */}
            {current.id === 'toan-thu' && (
              <blockquote className="m-0 rounded-lg border-l-2 border-l-[var(--astral-gold)] bg-[var(--bg-surface)] px-3.5 py-2.5 space-y-1">
                <p
                  className="m-0 text-[16px] leading-snug text-[var(--ink-deep)]"
                  style={{ fontFamily: "'Chiron Sung HK Variable', 'LXGW WenKai TC', serif" }}
                >
                  「先明格局，次看眾星。」
                </p>
                <p className="m-0 text-[13px] italic text-[var(--astral-gold-ink)]">
                  Tiên minh cách cục, thứ khán chúng tinh. — Đẩu Số Cốt Tủy Phú (Toàn Thư, Q.1)
                </p>
                <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  Nghĩa đời thường: Trước hết nhìn cấu trúc tổng thể của lá số (cách cục), rồi mới
                  xét chi tiết từng sao và điểm phá cách.
                </p>
              </blockquote>
            )}

            {/* Bắc Phái visual A/B/C/D & Phi Hóa / Tự Hóa → ← flow */}
            {current.id === 'bac-phai-phi-tinh' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5" aria-label="Sinh Niên Tứ Hóa A B C D">
                  {BAC_PHAI_DEMO_ABCD.map((item) => (
                    <span
                      key={item.code}
                      className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12.5px] font-medium"
                      style={{
                        backgroundColor:
                          item.code === 'A'
                            ? 'var(--sihua-loc-bg)'
                            : item.code === 'B'
                              ? 'var(--sihua-quyen-bg)'
                              : item.code === 'C'
                                ? 'var(--sihua-khoa-bg)'
                                : 'var(--sihua-ky-bg)',
                        borderColor:
                          item.code === 'A'
                            ? 'var(--sihua-loc-border)'
                            : item.code === 'B'
                              ? 'var(--sihua-quyen-border)'
                              : item.code === 'C'
                                ? 'var(--sihua-khoa-border)'
                                : 'var(--sihua-ky-border)',
                        color:
                          item.code === 'A'
                            ? 'var(--sihua-loc-ink)'
                            : item.code === 'B'
                              ? 'var(--sihua-quyen-ink)'
                              : item.code === 'C'
                                ? 'var(--sihua-khoa-ink)'
                                : 'var(--sihua-ky-ink)',
                      }}
                    >
                      <strong className="mono">{item.code}</strong>
                      <span>
                        {item.label}: {item.star} ({item.palace})
                      </span>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1">
                    <span>Mệnh [Mậu]</span>
                    <ArrowRight size={13} aria-hidden="true" />
                    <span>Quan Lộc · Lộc (A)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1">
                    <span className="mono font-semibold text-[var(--vermilion-ink)]">→</span>
                    <span>Tự Hóa Ly tâm (tán phát)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1">
                    <span className="mono font-semibold text-[var(--jade-ink)]">←</span>
                    <span>Tự Hóa Hướng tâm (thu hút)</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quiet Isolation Boundary Note */}
          <p className="m-0 flex items-start gap-2 text-[13px] leading-relaxed text-[var(--ink-muted)]">
            <ShieldCheck
              size={15}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-[var(--jade-ink)]"
            />
            <span>
              <strong className="font-semibold text-[var(--ink-secondary)]">
                Nguyên tắc cô lập hệ phái:
              </strong>{' '}
              {current.excludedLineVi} Khi xem lá số thật, hệ thống chỉ luận theo đúng 1 phái bạn
              chọn và chỉ mở bảng đối chiếu khi bạn chủ động bấm &ldquo;Đối chiếu 3 phái&rdquo;.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

export default ThreeSchoolsShowcase;
