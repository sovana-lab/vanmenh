import { useState } from 'react';
import { BookOpen, Check, Compass, Copy, Layers, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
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
  onOpenAgents,
}: LandingPageProps) {
  const [copiedMcp, setCopiedMcp] = useState(false);

  const handleCopyMcp = async () => {
    await copyTextWithFallback('npx -y sovana-mcp@0.4.1');
    setCopiedMcp(true);
    window.setTimeout(() => setCopiedMcp(false), 2000);
  };

  return (
    <div className="vm-workspace-column mx-auto max-w-[1120px] py-2 sm:py-4">
      {/* Clean Hero + Live Cast Form */}
      {!hasCast && (
        <section className="grid grid-cols-1 items-start lg:items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)] lg:gap-10">
          <div className="flex flex-col justify-between gap-5 pt-1 sm:pt-3 h-full min-w-0">
            <div className="flex flex-col gap-3.5 min-w-0">
              <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
                Tử Vi Đa Phái · Bát Tự · Chu Dịch
              </p>

              <h1 className="m-0 font-display text-[1.75rem] font-bold leading-[1.16] tracking-tight text-[var(--ink-deep)] sm:text-[2.35rem]">
                Lập Lá Số Tử Vi &amp; Bát Tự
              </h1>

              <p className="m-0 max-w-[52ch] text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                Tử Vi 3 phái (<strong className="text-[var(--ink-deep)]">Nam Phái</strong>,{' '}
                <strong className="text-[var(--ink-deep)]">Toàn Thư</strong>,{' '}
                <strong className="text-[var(--ink-deep)]">Bắc Phái Phi Tinh</strong>), Tứ Trụ Bát Tự, Chu Dịch Lục Hào và Chọn Ngày Tốt.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <a
                  href="/vi/east"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenStudio(false);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--ink-deep)] no-underline shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--bg-recessed)]"
                >
                  Mở Studio
                </a>
                <button
                  type="button"
                  onClick={onOpenGieoQue}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-4 py-2 text-sm font-semibold text-[var(--astral-gold-ink)] transition-colors hover:brightness-95 cursor-pointer"
                >
                  <Layers size={15} aria-hidden="true" />
                  <span>Gieo Quẻ Ngay</span>
                </button>
              </div>

              {/* Quiet desktop feature ledger */}
              <ul className="hidden lg:flex flex-col gap-2.5 mt-1 pt-4 border-t border-[var(--border-fine)] list-none m-0 p-0">
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] mt-0.5">
                    <Sparkles size={14} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="m-0 text-[13.5px] font-semibold leading-snug text-[var(--ink-deep)]">An 105+9 sao theo 3 phái chuẩn mực</p>
                    <p className="m-0 text-xs leading-snug text-[var(--ink-muted)]">
                      Đối chiếu trực tiếp Nam Phái Việt Nam, Toàn Thư và Bắc Phái Phi Tinh trên cùng một bản đồ.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)] mt-0.5">
                    <BookOpen size={14} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="m-0 text-[13.5px] font-semibold leading-snug text-[var(--ink-deep)]">6 chương luận giải đời thực kèm cổ thư</p>
                    <p className="m-0 text-xs leading-snug text-[var(--ink-muted)]">
                      Đọc hiểu ngay bằng tiếng Việt tự nhiên và mở căn cứ trích dẫn chữ Hán khi cần kiểm chứng.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)] mt-0.5">
                    <ShieldCheck size={14} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="m-0 text-[13.5px] font-semibold leading-snug text-[var(--ink-deep)]">Riêng tư tại chỗ, miễn phí 100%</p>
                    <p className="m-0 text-xs leading-snug text-[var(--ink-muted)]">
                      Không tài khoản, không lưu hồ sơ lên máy chủ, in A4 chuẩn lưu trữ hoặc xuất ảnh độ nét cao.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            {/* Humanistic calligraphic counterweight plaque */}
            <aside
              data-testid="humanistic-motto"
              aria-label="Tâm pháp học thuật"
              className="vm-motto-plaque flex-1 flex flex-col justify-center"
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
                  <span className="vm-motto-shimmer-text vm-motto-shimmer-text--second">Hiểu thời để giữ mình</span>
                </p>

                <p className="vm-motto-subtitle">
                  Soi lá số để tỏ lòng mình · Gặp sóng gió biết đường chuyển hóa
                </p>
              </div>
            </aside>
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

      {/* 3 Single-Surface Capability Cards */}
      {!hasCast && (
        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Năng lực cốt lõi">
          <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]">
              <Sparkles size={16} aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
              Tinh Bàn 3 Phái &amp; Hỏi Chuyên Gia
            </h2>
            <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Đọc song song bản đồ 12 cung cùng 6 chương luận giải, lộ trình 10 Đại Vận 100 năm và hỏi đáp trực tiếp theo lá số, in A4 chuẩn lưu trữ.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]">
              <Compass size={16} aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
              Bát Tự · Hợp Bàn · Trạch Nhật · Khảo Giờ
            </h2>
            <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Tứ Trụ Điều Hậu, Lục Hào Tăng San Bốc Dịch, Hợp Bàn 3 chế độ (Hôn nhân, Đối tác, Cha mẹ – Con cái), Chọn Ngày Tốt &amp; Định Bàn Bayes 96 câu.
            </p>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-2.5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]">
                <Terminal size={16} aria-hidden="true" />
              </div>
              <h2 className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
                Lõi Mở SOVANA &amp; MCP 0.4.1
              </h2>
              <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Gọi từ Claude Desktop, Cursor, Antigravity qua 10 công cụ tất định hoặc HTTP Oracle <code className="font-code text-xs">/api/agent</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyMcp()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-1.5 font-code text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <span className="truncate">npx -y sovana-mcp@0.4.1</span>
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
