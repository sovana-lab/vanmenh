import { useRef, useState } from 'react';
import { ArrowRight, CalendarCheck, Check, Copy, Layers } from 'lucide-react';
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

  const entryRef = useRef<HTMLDivElement>(null);

  function focusProfile() {
    const entry = entryRef.current;
    if (!entry) return;
    entry.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    entry.querySelector<HTMLInputElement>('input[type="text"]')?.focus({ preventScroll: true });
  }

  const form = (
    <div ref={entryRef} id="landing-profile" className="min-w-0 scroll-mt-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <BirthProfileForm
        variant="onboarding"
        title={hasCast ? 'Chỉnh sửa ngày giờ sinh' : 'Lập Lá Số Mới'}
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
  );

  if (hasCast) return <div className="mx-auto w-full max-w-[560px] p-4">{form}</div>;

  return (
    <div className="vm-workspace-column mx-auto max-w-[1180px] px-4 py-3 sm:px-6 sm:py-6">
      <section className="mx-auto grid w-full max-w-[540px] grid-cols-1 gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-6">
        <header className="min-w-0 lg:pt-3">
          <p className="mb-3 hidden items-center gap-3 text-[13px] font-semibold uppercase tracking-[0.15em] text-[var(--astral-gold-ink)] lg:flex">
            <span aria-hidden="true" className="h-px w-8 bg-[var(--astral-gold)]" />
            Đọc lá số trong 30 giây
          </p>
          <h1 className="font-display text-[1.6rem] font-bold leading-tight tracking-[-0.015em] text-[var(--ink-deep)] sm:text-[2.35rem] lg:text-[2.5rem]">
            Lập Lá Số Tử Vi &amp; Bát Tự
          </h1>
          <p className="mt-2 max-w-[45ch] text-[1rem] leading-relaxed text-[var(--ink-secondary)] lg:text-[1.1rem]">
            Nhập ngày sinh để đọc bản tóm tắt. Nếu chưa rõ giờ sinh, bạn vẫn có thể bắt đầu.
          </p>
          <button
            type="button"
            aria-controls="landing-profile"
            onClick={focusProfile}
            className="mt-1 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--astral-gold-ink)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold-ink)] lg:mt-4 lg:rounded-lg lg:bg-[var(--vermilion-anchor)] lg:px-5 lg:text-[var(--vermilion-cta-text)]"
          >
            Mở Studio
            <ArrowRight size={16} aria-hidden="true" className="rotate-90 lg:rotate-0" />
          </button>
        </header>

        {form}

        <div className="vm-hero-scroll-card vm-imperial-card min-w-0 lg:col-start-1 lg:row-start-2" data-testid="hero-mountain-artwork">
          <div className="vm-hero-mountain-frame flex-1">
            <picture className="absolute inset-0">
              <source srcSet="/brand/son-thuy-hero.webp" type="image/webp" />
              <img
                src="/brand/son-thuy-hero.jpg"
                alt="Tranh sơn thủy thủy mặc núi non mây phủ trên giấy dó"
                className="vm-hero-mountain-img"
                loading="lazy"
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
      </section>

      <nav aria-label="Công cụ khác" className="mx-auto flex w-full max-w-[540px] flex-wrap items-center justify-center gap-3 border-y border-[var(--border-fine)] py-4 lg:max-w-none">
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
      </nav>

      <div className="mx-auto flex w-full max-w-[540px] flex-col items-start gap-2 text-[var(--ink-secondary)] lg:max-w-none lg:flex-row lg:justify-between">
        <p className="py-2 text-sm leading-relaxed">
          Miễn phí. Hồ sơ bạn chọn lưu chỉ nằm trong trình duyệt này.
        </p>
        <details className="min-w-0 text-sm">
          <summary className="min-h-[44px] cursor-pointer py-2 font-semibold text-[var(--ink-secondary)]">
            Tích hợp cho nhà phát triển
          </summary>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label={copiedMcp ? "Đã sao chép" : "Sao chép lệnh npx -y sovana-mcp"}
              onClick={() => void handleCopyMcp()}
              className="inline-flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-1.5 font-code text-[13px] font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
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
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ink-deep)] no-underline hover:border-[var(--border-strong)]"
            >
              Hướng dẫn
            </a>
          </div>
        </details>
      </div>
    </div>
  );
}
