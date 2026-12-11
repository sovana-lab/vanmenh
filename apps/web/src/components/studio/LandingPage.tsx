import { useState } from 'react';
import { CalendarCheck, Check, Compass, Copy, Layers, Sparkles, Terminal } from 'lucide-react';
import '../../styles/motto-shimmer.css';
import { copyTextWithFallback } from '../../lib/clipboard';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebTemporalViewModel } from '../../types/viewModels';
import { BirthProfileForm } from './BirthProfileForm';

export interface LandingPageProps {
  profile: BirthProfileState;
  temporal: WebTemporalViewModel | null;
  isLunarDivergentVnCn: boolean;
  hasCast: boolean;
  onCloseTray?: () => void;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onSelectPreset: (presetProfile: BirthProfileState) => void;
  onResetBlank: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
  onOpenStudio: (demo?: boolean) => void;
  onOpenGieoQue: () => void;
  onOpenTrachNhat?: () => void;
  onOpenAgents: () => void;
}

export function LandingPage({
  profile,
  temporal,
  isLunarDivergentVnCn,
  hasCast,
  onCloseTray,
  onUpdateProfile,
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
  onOpenStudio,
  onOpenGieoQue,
  onOpenTrachNhat,
  onOpenAgents,
}: LandingPageProps) {
  const [copiedMcp, setCopiedMcp] = useState(false);

  const handleCopyMcp = async () => {
    await copyTextWithFallback('npx -y sovana-mcp');
    setCopiedMcp(true);
    window.setTimeout(() => setCopiedMcp(false), 2000);
  };

  return (
    <div className="vm-workspace-column mx-auto max-w-[1200px] overflow-x-clip px-3 py-3 sm:px-5 sm:py-6">
      {/* Clean 50/50 Editorial Sheet: Ceremonial Title + Mountain Scroll + Motto | Live Cast Form */}
      {!hasCast && (
        <section className="grid grid-cols-1 items-start lg:items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-10">
          <div className="flex flex-col gap-5 pt-1 h-full min-w-0">
            {/* Ceremonial Eyebrow + Display Title */}
            <div className="flex flex-col gap-3 min-w-0">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-px w-6 bg-[var(--astral-gold)]/70" />
                <p className="m-0 font-code text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--astral-gold-ink)]">
                  Tử Vi 3 Phái · Bát Tự · Chu Dịch
                </p>
              </div>

              <h1 className="m-0 font-display text-[1.95rem] font-bold leading-[1.12] tracking-[-0.018em] text-[var(--ink-deep)] sm:text-[2.55rem]">
                Lập Lá Số Tử Vi &amp; Bát Tự
              </h1>

              <p className="m-0 max-w-[48ch] text-[15.5px] leading-[1.7] text-[var(--ink-secondary)]">
                Đọc bản tóm tắt tiếng Việt đời thường dễ hiểu trước, mở toàn bàn 12 cung bất cứ lúc nào bạn muốn soi kỹ hơn.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="/vi/east"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenStudio(false);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4.5 py-2 text-sm font-semibold text-[var(--ink-deep)] no-underline shadow-[var(--shadow-card)] transition-colors hover:border-[var(--astral-gold-border)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vermilion-anchor)]"
                >
                  Mở Studio
                </a>
                <button
                  type="button"
                  onClick={onOpenGieoQue}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-4.5 py-2 text-sm font-semibold text-[var(--astral-gold-ink)] transition-colors hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold-ink)] cursor-pointer"
                >
                  <Layers size={15} aria-hidden="true" />
                  <span>Gieo Quẻ Ngay</span>
                </button>
                {onOpenTrachNhat && (
                  <button
                    type="button"
                    onClick={onOpenTrachNhat}
                    data-testid="landing-trach-nhat-cta"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4.5 py-2 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--astral-gold-border)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vermilion-anchor)] cursor-pointer"
                  >
                    <CalendarCheck size={15} aria-hidden="true" />
                    <span>Xem Ngày Đẹp</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mountain Landscape Sơn Thủy Scroll + Shimmering Motto Below */}
            <div
              className="vm-hero-scroll-card vm-imperial-card flex-1"
              data-testid="hero-mountain-artwork"
            >
              <div className="vm-hero-mountain-frame flex-1">
                <picture>
                  <source srcSet="/brand/son-thuy-hero.webp" type="image/webp" />
                  <img
                    src="/brand/son-thuy-hero.jpg"
                    alt="Tranh sơn thủy thủy mặc núi non mây phủ trên giấy dó"
                    className="vm-hero-mountain-img"
                    loading="eager"
                    decoding="async"
                  />
                </picture>
                <div aria-hidden="true" className="vm-hero-mountain-fade" />
              </div>

              <aside
                data-testid="humanistic-motto"
                aria-label="Tâm pháp học thuật"
                className="vm-motto-plaque"
              >
                <span aria-hidden="true" className="vm-motto-sparkle vm-motto-sparkle--tl" />
                <span aria-hidden="true" className="vm-motto-sparkle vm-motto-sparkle--tr" />
                <span aria-hidden="true" className="vm-motto-sparkle vm-motto-sparkle--bl" />
                <span aria-hidden="true" className="vm-motto-sparkle vm-motto-sparkle--br" />

                <div className="vm-motto-inner">
                  <div className="vm-motto-seal-row" aria-hidden="true">
                    <span className="vm-motto-rule" />
                    <span lang="zh-Hant" className="vm-motto-seal">
                      修
                    </span>
                    <span className="vm-motto-rule" />
                  </div>

                  <p className="vm-motto-couplet font-classical">
                    <span className="vm-motto-shimmer-text">Biết mệnh để tu tâm</span>
                    <span className="sr-only"> · </span>
                    <span className="vm-motto-shimmer-text vm-motto-shimmer-text--second">
                      Hiểu thời để giữ mình
                    </span>
                  </p>

                  <p className="vm-motto-subtitle">
                    Soi lá số để tỏ lòng mình
                    <br />
                    Gặp sóng gió biết đường chuyển hóa
                  </p>
                </div>
              </aside>
            </div>
          </div>

          <div className="min-w-0">
            <BirthProfileForm
              variant="onboarding"
              title="Lập Lá Số Mới"
              profile={profile}
              temporal={temporal}
              isLunarDivergentVnCn={isLunarDivergentVnCn}
              onCloseTray={onCloseTray}
              onUpdateProfile={onUpdateProfile}
              onSelectPreset={onSelectPreset}
              onResetBlank={onResetBlank}
              onProceedStep2={onProceedStep2}
              onSkipToStep3={onSkipToStep3}
            />
          </div>
        </section>
      )}

      {/* Editing existing chart on / */}
      {hasCast && (
        <div className="mx-auto w-full max-w-[560px]">
          <BirthProfileForm
            variant="onboarding"
            title="Chỉnh sửa ngày giờ sinh"
            profile={profile}
            temporal={temporal}
            isLunarDivergentVnCn={isLunarDivergentVnCn}
            onCloseTray={onCloseTray}
            onUpdateProfile={onUpdateProfile}
            onSelectPreset={onSelectPreset}
            onResetBlank={onResetBlank}
            onProceedStep2={onProceedStep2}
            onSkipToStep3={onSkipToStep3}
          />
        </div>
      )}

      {/* Refined Engineering Craft Signature Strip */}
      {!hasCast && (
        <div
          aria-label="Chuẩn mực kỹ thuật và quyền riêng tư"
          className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-y border-[var(--border-fine)] py-3 font-code text-[11.5px] tracking-[0.06em] text-[var(--ink-muted)]"
        >
          <span className="text-[var(--astral-gold-ink)]">Lịch Thiên Văn Chuẩn Mực</span>
          <span aria-hidden="true">·</span>
          <span>Giờ Mặt Trời Thật</span>
          <span aria-hidden="true">·</span>
          <span>Khảo Giờ Sinh Bayesian</span>
          <span aria-hidden="true">·</span>
          <span>Miễn Phí 100% &amp; Không Lưu PII</span>
        </div>
      )}

      {/* 3 Single-Surface Capability Cards */}
      {!hasCast && (
        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Năng lực cốt lõi">
          <div className="vm-imperial-card flex flex-col gap-2.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]">
              <Sparkles size={16} aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
              Tinh Bàn 3 Phái &amp; Hỏi Chuyên Gia
            </h2>
            <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Đọc song song bản đồ 12 cung cùng đường cong 10 Đại Vận 100 năm, 6 chương luận giải và hỏi đáp trực tiếp theo lá số.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]">
              <Compass size={16} aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
              Bát Tự, Hợp Bàn, Trạch Nhật và Khảo Giờ
            </h2>
            <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Tứ Trụ Ngũ Hành Sinh Khắc, Lục Hào 3D, Hợp Bàn 3 chế độ, Chọn Ngày Tốt &amp; Định Bàn Bayes 96 câu.
            </p>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-2.5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]">
                <Terminal size={16} aria-hidden="true" />
              </div>
              <h2 className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
                Lõi Mở SOVANA &amp; MCP
              </h2>
              <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                14 công cụ Đông và Tây chuẩn thiên văn cho Claude, Cursor, Antigravity hoặc HTTP <code className="font-code text-xs">/api/agent</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyMcp()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-1.5 font-code text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <span className="truncate">npx -y sovana-mcp</span>
                {copiedMcp ? <Check size={14} className="shrink-0 text-[var(--jade-ink)]" /> : <Copy size={14} className="shrink-0" />}
              </button>
              <a
                href="/agents"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAgents();
                }}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] no-underline hover:border-[var(--border-strong)]"
              >
                Hướng dẫn
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
