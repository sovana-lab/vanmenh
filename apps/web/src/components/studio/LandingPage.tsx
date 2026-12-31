import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Calendar,
  Check,
  Coins,
  Copy,
  FolderHeart,
  Globe,
  LayoutGrid,
  MessageSquare,
  PenLine,
  ScanLine,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import '../../styles/motto-shimmer.css';
import '../../styles/landing-sanctuary.css';
import { copyTextWithFallback } from '../../lib/clipboard';
import { sacredAudio } from '../../lib/sacredAudio';
import { getPreferredScrollBehavior } from '../../lib/scroll';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebTemporalViewModel } from '../../types/viewModels';
import { TienSinhCompanion } from '../companion/TienSinhCompanion';
import { Astrolabe3DStage } from './Astrolabe3DStage';
import { InteractiveAstrolabePreview } from './InteractiveAstrolabePreview';
import { LazyBirthProfileForm } from './LazyBirthProfileForm';
import { ThreeSchoolsShowcase } from './ThreeSchoolsShowcase';
import { Tilt3DCard } from './Tilt3DCard';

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
  onOpenAgents: () => void;
  onStartNewChart?: () => void;
  onOpenScanChart?: () => void;
  onOpenGieoQue?: () => void;
  onOpenTrachNhat?: () => void;
  onOpenQimen?: () => void;
  onOpenWest?: () => void;
  onOpenHopBan?: () => void;
  onOpenAskExpert?: () => void;
  onOpenSavedProfiles?: () => void;
  savedProfilesCount?: number;
}

const PILLAR_SPECIMEN = [
  { label: 'Năm', value: 'Giáp Tý', optional: false },
  { label: 'Tháng', value: 'Bính Dần', optional: false },
  { label: 'Ngày', value: 'Mậu Thìn', optional: false },
  { label: 'Giờ', value: 'Tùy chọn', optional: true },
] as const;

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
  onOpenAgents,
  onStartNewChart,
  onOpenScanChart,
  onOpenGieoQue,
  onOpenTrachNhat,
  onOpenQimen,
  onOpenWest,
  onOpenHopBan,
  onOpenAskExpert,
  onOpenSavedProfiles,
  savedProfilesCount,
}: LandingPageProps) {
  const [showInlineForm, setShowInlineForm] = useState(false);
  const [showCastEditForm, setShowCastEditForm] = useState(false);
  const [scanHint, setScanHint] = useState(false);
  const [copiedMcp, setCopiedMcp] = useState(false);

  const entryRef = useRef<HTMLElement>(null);
  const startBtnRef = useRef<HTMLButtonElement>(null);
  const formTriggerRef = useRef<HTMLElement | null>(null);
  const wasInlineFormOpenRef = useRef(false);
  const isMountedRef = useRef(true);
  const copyTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (showInlineForm && !onStartNewChart) {
      const entry = entryRef.current;
      if (entry) {
        entry.scrollIntoView?.({ block: 'start', behavior: getPreferredScrollBehavior() });
        entry.querySelector<HTMLInputElement>('input[type="text"]')?.focus({ preventScroll: true });
      }
    } else if (wasInlineFormOpenRef.current && !showInlineForm) {
      const target =
        formTriggerRef.current && formTriggerRef.current.isConnected
          ? formTriggerRef.current
          : startBtnRef.current;
      target?.focus({ preventScroll: true });
      formTriggerRef.current = null;
    }
    wasInlineFormOpenRef.current = showInlineForm;
  }, [showInlineForm, onStartNewChart]);

  const handleCopyMcp = async () => {
    sacredAudio.playWoodblockTap();
    const copied = await copyTextWithFallback('npx -y sovana-mcp');
    if (!copied || !isMountedRef.current) return;
    setCopiedMcp(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setCopiedMcp(false);
      }
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleStartChart = (e?: ReactMouseEvent<HTMLButtonElement>) => {
    sacredAudio.playWoodblockTap();
    setScanHint(false);
    if (onStartNewChart) {
      onStartNewChart();
      return;
    }
    const triggerEl =
      e?.currentTarget ??
      (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null) ??
      startBtnRef.current;
    if (triggerEl) {
      formTriggerRef.current = triggerEl;
    }
    if (showInlineForm) {
      const entry = entryRef.current;
      if (entry) {
        entry.scrollIntoView?.({ block: 'start', behavior: getPreferredScrollBehavior() });
        entry.querySelector<HTMLInputElement>('input[type="text"]')?.focus({ preventScroll: true });
      }
      return;
    }
    setShowInlineForm(true);
  };

  const handleScanChart = () => {
    sacredAudio.playWoodblockTap();
    if (onOpenScanChart) {
      onOpenScanChart();
      return;
    }
    setScanHint(true);
  };

  const handleCollapseForm = () => {
    sacredAudio.playWoodblockTap();
    setShowInlineForm(false);
  };

  if (hasCast) {
    const activeProfileName = profile.fullName.trim() || 'Hồ sơ hiện tại';
    const castDateSummary =
      profile.hasBirthDate !== false
        ? `${profile.gender === 'male' ? 'Nam' : 'Nữ'} · DL ${profile.day}/${profile.month}/${profile.year}${profile.birthLocation.trim() ? ` · ${profile.birthLocation.trim()}` : ''}`
        : null;
    const castShortcuts = [
      onOpenAskExpert
        ? {
            id: 'landing-cast-tool-expert',
            label: 'Hỏi Chuyên Gia',
            icon: MessageSquare,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenAskExpert();
            },
          }
        : null,
      onOpenGieoQue
        ? {
            id: 'landing-cast-tool-gieo-que',
            label: 'Gieo Quẻ Lục Hào',
            icon: Coins,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenGieoQue();
            },
          }
        : null,
      onOpenTrachNhat
        ? {
            id: 'landing-cast-tool-trach-nhat',
            label: 'Trạch Nhật',
            icon: Calendar,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenTrachNhat();
            },
          }
        : null,
      onOpenHopBan
        ? {
            id: 'landing-cast-tool-hop-ban',
            label: 'Hợp Bàn 2 Lá Số',
            icon: Users,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenHopBan();
            },
          }
        : null,
      onOpenQimen
        ? {
            id: 'landing-cast-tool-qimen',
            label: 'Kỳ Môn Độn Giáp',
            icon: LayoutGrid,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenQimen();
            },
          }
        : null,
      onOpenWest
        ? {
            id: 'landing-cast-tool-west',
            label: 'Tây Phương & Vedic',
            icon: Globe,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenWest();
            },
          }
        : null,
      (savedProfilesCount ?? 0) > 0 && onOpenSavedProfiles
        ? {
            id: 'landing-cast-tool-saved',
            label: `Hồ sơ đã lưu (${savedProfilesCount})`,
            icon: FolderHeart,
            onClick: () => {
              sacredAudio.playWoodblockTap();
              onOpenSavedProfiles();
            },
          }
        : null,
    ].filter((item): item is NonNullable<typeof item> => item !== null);

    return (
      <div className="vm-sanctuary-page">
        <section
          data-testid="landing-resume-chart-bar"
          aria-label="Lá số đang mở và công cụ nhanh"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="m-0 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--astral-gold-ink)]">
                Lá số đang mở
              </p>
              <p className="m-0 mt-1 text-base font-bold text-[var(--ink-deep)] truncate">
                {activeProfileName}
              </p>
              {castDateSummary && (
                <p className="mono m-0 mt-0.5 text-xs text-[var(--ink-muted)]">
                  {castDateSummary}
                </p>
              )}
            </div>
            <button
              type="button"
              data-testid="landing-continue-chart-btn"
              className="vm-sanctuary-cta-primary shrink-0"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                if (onCloseTray) {
                  onCloseTray();
                } else {
                  onOpenStudio(false);
                }
              }}
            >
              <span>Tiếp tục xem lá số hiện tại</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>

          {/* Quick chart switch actions — form stays collapsed by default to eliminate duplicate clutter */}
          <div className="flex flex-wrap gap-2 border-t border-[var(--border-fine)] pt-3">
            {onOpenScanChart && (
              <button
                type="button"
                data-testid="landing-scan-chart-btn"
                onClick={handleScanChart}
                className="vm-entry-portal-secondary vm-entry-portal-secondary--compact"
              >
                <ScanLine size={16} aria-hidden="true" />
                <span>Quét ảnh lá số khác</span>
              </button>
            )}

            <button
              type="button"
              data-testid="landing-new-chart-toggle-btn"
              aria-expanded={showCastEditForm}
              onClick={() => {
                sacredAudio.playWoodblockTap();
                if (onStartNewChart) {
                  onStartNewChart();
                } else {
                  setShowCastEditForm((prev) => !prev);
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3.5 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--astral-gold-border)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <PenLine size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
              <span>{showCastEditForm ? 'Thu gọn biểu mẫu' : 'Nhập lá số mới'}</span>
            </button>
          </div>

          {castShortcuts.length > 0 && (
            <nav
              data-testid="landing-cast-quick-tools"
              aria-label="Mở nhanh công cụ"
              className="flex flex-wrap gap-2 border-t border-[var(--border-fine)] pt-3"
            >
              {castShortcuts.map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <button
                    key={shortcut.id}
                    type="button"
                    data-testid={shortcut.id}
                    onClick={shortcut.onClick}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm font-medium text-[var(--ink-deep)] transition-colors hover:border-[var(--astral-gold-border)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
                  >
                    <Icon size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
                    <span>{shortcut.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </section>

        {showCastEditForm && (
          <section
            ref={entryRef}
            id="landing-profile"
            data-testid="landing-inline-form-panel"
            aria-label="Chỉnh sửa ngày giờ sinh"
            className="vm-sanctuary-form-drawer"
          >
            <div className="vm-sanctuary-form-header">
              <h2>Nhập lá số mới</h2>
              <button
                type="button"
                className="vm-sanctuary-form-collapse-btn"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setShowCastEditForm(false);
                }}
              >
                <X size={16} aria-hidden="true" />
                <span>Thu gọn</span>
              </button>
            </div>
            <LazyBirthProfileForm
              variant="onboarding"
              title="Nhập lá số mới"
              profile={profile}
              temporal={temporal}
              isLunarDivergentVnCn={isLunarDivergentVnCn}
              onCloseTray={() => setShowCastEditForm(false)}
              onUpdateProfile={onUpdateProfile}
              onSelectPreset={onSelectPreset}
              onResetBlank={onResetBlank}
              onProceedStep2={onProceedStep2}
              onSkipToStep3={onSkipToStep3}
            />
          </section>
        )}
      </div>
    );
  }

  // Strictly complementary tools — NO duplicate "Luận giải & Toàn bàn 12 cung" card
  const tools = [
    {
      id: 'landing-tool-expert',
      title: 'Hỏi Chuyên Gia theo lá số',
      desc: 'Đặt câu hỏi cụ thể về sự nghiệp, gia đạo, chuyển dịch và nhận giải đáp bám sát cung hạn.',
      icon: MessageSquare,
      onClick: () => {
        sacredAudio.playWoodblockTap();
        if (onOpenAskExpert) {
          onOpenAskExpert();
        } else {
          onOpenStudio(false);
        }
      },
    },
    {
      id: 'landing-tool-gieo-que',
      title: 'Gieo Quẻ Lục Hào & Bát Tự',
      desc: 'Gieo 6 hào đồng xu truyền thống, lập quẻ Chu Dịch kết hợp tiết khí ngày giờ hiện tại.',
      icon: Coins,
      onClick: () => {
        sacredAudio.playWoodblockTap();
        if (onOpenGieoQue) {
          onOpenGieoQue();
        } else {
          onOpenStudio(false);
        }
      },
    },
    {
      id: 'landing-tool-trach-nhat',
      title: 'Chọn Ngày Tốt (Trạch Nhật)',
      desc: 'Tra cứu ngày giờ cát lợi theo Đổng Công, Kiến Trừ và đối chiếu xung hợp với bản mệnh.',
      icon: Calendar,
      onClick: () => {
        sacredAudio.playWoodblockTap();
        if (onOpenTrachNhat) {
          onOpenTrachNhat();
        } else {
          onOpenStudio(false);
        }
      },
    },
    {
      id: 'landing-tool-hop-ban',
      title: 'Hợp Bàn 2 Lá Số',
      desc: 'Đối chiếu tương hợp phu thê hoặc cộng sự qua cấu trúc cung vị, Tứ Hóa và Ngũ Hành.',
      icon: Users,
      onClick: () => {
        sacredAudio.playWoodblockTap();
        if (onOpenHopBan) {
          onOpenHopBan();
        } else {
          onOpenStudio(false);
        }
      },
    },
    {
      id: 'landing-tool-agents',
      title: 'Kết nối AI Agents / MCP',
      desc: 'Tích hợp máy chủ MCP chuẩn 2025-06-18 để AI đọc lá số chính xác từ động cơ tính toán.',
      icon: Terminal,
      onClick: () => {
        sacredAudio.playWoodblockTap();
        onOpenAgents();
      },
    },
  ] as const;

  return (
    <div className="vm-sanctuary-page">
      {/* Section 1: Above-the-Fold Hero Sanctuary */}
      <section className="vm-sanctuary-hero" aria-labelledby="landing-hero-heading">
        <div className="vm-sanctuary-editorial">
          <p className="vm-sanctuary-eyebrow">
            <span aria-hidden="true" className="vm-sanctuary-eyebrow-rule" />
            <span>KHÂM THIÊN GIÁM · TỬ VI TÂN BIÊN &amp; BÁT TỰ ĐỘC LẬP</span>
          </p>

          <h1 id="landing-hero-heading" className="vm-sanctuary-h1">
            Soi lá số sâu từ cổ thư — minh bạch từng căn cứ
          </h1>

          <p className="vm-sanctuary-lead">
            Luận giải 6 chương chuyên sâu đối chiếu <em>Tử Vi Đẩu Số Tân Biên</em> &amp;{' '}
            <em>Tử Bình Chân Thuyên</em>, phân biệt rõ sao cư với sao mượn. Chưa rõ giờ sinh vẫn
            đọc được ngay 3 trụ theo ngày mà không bị ép đoán mò.
          </p>

          {/* SINGLE Unified Entry Portal — Dual Mode: Manual Entry OR Chart Image Scan */}
          <div
            className="vm-entry-portal"
            data-testid="landing-unified-entry-portal"
            role="region"
            aria-label="Cổng lập lá số duy nhất"
          >
            <div className="vm-entry-portal-buttons">
              <button
                ref={startBtnRef}
                type="button"
                data-testid="landing-start-chart-btn"
                className="vm-sanctuary-cta-primary vm-entry-portal-btn"
                aria-expanded={onStartNewChart ? undefined : showInlineForm}
                aria-controls={onStartNewChart ? undefined : 'landing-profile'}
                onClick={handleStartChart}
              >
                <PenLine size={17} aria-hidden="true" />
                <span>Nhập ngày giờ sinh</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="landing-scan-chart-btn"
                className="vm-entry-portal-secondary vm-entry-portal-btn"
                onClick={handleScanChart}
              >
                <ScanLine size={17} aria-hidden="true" />
                <span>Quét ảnh lá số</span>
              </button>
            </div>

            {scanHint && !onOpenScanChart && (
              <p role="status" className="vm-entry-portal-hint">
                Tính năng quét ảnh sẽ khả dụng khi mở từ ứng dụng đầy đủ. Bạn có thể chọn
                &ldquo;Nhập ngày giờ sinh&rdquo; để lập lá số ngay.
              </p>
            )}

            <div className="vm-entry-portal-foot">
              <a
                href="/vi/east?demo=1"
                data-testid="landing-demo-chart-btn"
                className="vm-entry-demo-link"
                onClick={(e) => {
                  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  sacredAudio.playWoodblockTap();
                  onOpenStudio(true);
                }}
              >
                <BookOpenCheck size={16} aria-hidden="true" />
                <span>Xem thử lá số mẫu</span>
              </a>

              {(savedProfilesCount ?? 0) > 0 && onOpenSavedProfiles ? (
                <button
                  type="button"
                  data-testid="landing-saved-profiles-btn"
                  className="vm-sanctuary-saved-link"
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    onOpenSavedProfiles();
                  }}
                >
                  <FolderHeart size={16} aria-hidden="true" />
                  <span>Hồ sơ đã lưu ({savedProfilesCount})</span>
                </button>
              ) : null}
            </div>
          </div>

          <ul className="vm-sanctuary-trust-strip" aria-label="Cam kết công cụ">
            <li>Miễn phí · Chỉ lưu trên máy bạn</li>
            <li>Đọc theo ngày nếu chưa rõ giờ</li>
            <li>Chuẩn MCP 2025-06-18</li>
          </ul>
        </div>

        <div className="vm-sanctuary-art-col">
          <div
            className="vm-hero-scroll-card vm-imperial-card min-w-0"
            data-testid="hero-mountain-artwork"
          >
            <div className="vm-hero-mountain-frame flex-1">
              <div className="vm-hero-mountain-mat">
                <picture className="vm-hero-mountain-picture">
                  <img
                    src="/brand/hero-sanctuary-v5.webp"
                    srcSet="/brand/hero-sanctuary-v5-480w.webp 480w, /brand/hero-sanctuary-v5-768w.webp 768w, /brand/hero-sanctuary-v5.webp 1152w"
                    sizes="(max-width: 639px) calc(100vw - 2rem), (max-width: 1023px) calc(100vw - 3rem), 540px"
                    alt="Khâm Thiên Giám Tĩnh Thất với thiên bàn Tử Vi vàng son và ánh đèn dầu ấm áp"
                    className="vm-hero-mountain-img"
                    width={1152}
                    height={864}
                    decoding="async"
                    {...({ fetchpriority: 'high' } as Record<string, string>)}
                  />
                </picture>
                <div aria-hidden="true" className="vm-hero-mountain-fade" />
                <Astrolabe3DStage />
              </div>
            </div>

            <div className="vm-hero-companion-band">
              <TienSinhCompanion
                mode="inline"
                mood="greeting"
                size="sm"
                message="Chào hữu duyên. Nhập ngày sinh hoặc quét ảnh lá số để khởi mở."
              />
            </div>

            <aside
              data-testid="humanistic-motto"
              aria-label="Tâm pháp học thuật"
              className="vm-motto-plaque"
            >
              <span aria-hidden="true" className="vm-motto-corner vm-motto-corner--tl" />
              <span aria-hidden="true" className="vm-motto-corner vm-motto-corner--tr" />
              <span aria-hidden="true" className="vm-motto-corner vm-motto-corner--bl" />
              <span aria-hidden="true" className="vm-motto-corner vm-motto-corner--br" />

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
                  <span className="vm-motto-shimmer-text">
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
      </section>

      {/* Collapsible On-Demand Form Panel (appears when user picks "Nhập ngày giờ sinh") */}
      {!onStartNewChart && showInlineForm ? (
        <section
          ref={entryRef}
          id="landing-profile"
          data-testid="landing-inline-form-panel"
          aria-label="Nhập thông tin lập lá số"
          className="vm-sanctuary-form-drawer"
        >
          <div className="vm-sanctuary-form-header">
            <h2>Khởi lập lá số mới</h2>
            <button
              type="button"
              data-testid="landing-collapse-form-btn"
              className="vm-sanctuary-form-collapse-btn"
              onClick={handleCollapseForm}
            >
              <X size={16} aria-hidden="true" />
              <span>Thu gọn</span>
            </button>
          </div>

          <LazyBirthProfileForm
            variant="onboarding"
            title="Lập Lá Số Mới"
            profile={profile}
            temporal={temporal}
            isLunarDivergentVnCn={isLunarDivergentVnCn}
            onCloseTray={handleCollapseForm}
            onUpdateProfile={onUpdateProfile}
            onSelectPreset={onSelectPreset}
            onResetBlank={onResetBlank}
            onProceedStep2={onProceedStep2}
            onSkipToStep3={onSkipToStep3}
          />
        </section>
      ) : null}

      {/* Onboarding story band: concise 3 steps — NO duplicate CTA button or duplicate trust strip */}
      <section
        data-testid="landing-onboarding-story"
        aria-labelledby="landing-story-heading"
        className="vm-sanctuary-section"
      >
        <div className="vm-sanctuary-section-head">
          <p className="vm-sanctuary-section-kicker">Hành trình 60 giây</p>
          <h2 id="landing-story-heading" className="vm-sanctuary-section-title">
            Ba bước từ ngày sinh đến bản đồ cuộc đời
          </h2>
          <p className="vm-sanctuary-section-subtitle">
            Không cần tài khoản, không cần để lại số điện thoại. Nhập ngày giờ sinh hoặc quét ảnh
            lá số sẵn có — hệ thống an sao tại chỗ và dẫn nguồn rõ ràng.
          </p>
        </div>

        <div className="vm-sanctuary-preview-grid items-stretch">
          <Tilt3DCard className="h-full rounded-xl" maxTiltDeg={4.5}>
            <article className="vm-sanctuary-preview-card flex flex-col h-full">
              <div className="vm-sanctuary-card-index">Bước 1</div>
              <h3 className="vm-sanctuary-card-title text-pretty">Nhập ngày sinh hoặc quét ảnh lá số</h3>
              <p className="vm-sanctuary-card-body text-pretty">
                Gõ nhanh ngày sinh Dương/Âm lịch hoặc tải ảnh lá số để AI đọc giúp. Chưa rõ giờ sinh
                vẫn đọc đủ 3 trụ Bát Tự mà không đoán mò; múi giờ lịch sử <strong>1960–1975</strong>{' '}
                được tự quy đổi chính xác.
              </p>
            </article>
          </Tilt3DCard>

          <Tilt3DCard className="h-full rounded-xl" maxTiltDeg={4.5}>
            <article className="vm-sanctuary-preview-card flex flex-col h-full">
              <div className="vm-sanctuary-card-index">Bước 2</div>
              <h3 className="vm-sanctuary-card-title text-pretty">Đọc dễ hiểu trước, học thuật sau</h3>
              <p className="vm-sanctuary-card-body text-pretty">
                Mặc định mở chế độ đọc đời thường gọn gàng với 4 thẻ Sự nghiệp · Tiền bạc · Tình cảm ·
                Sức khỏe. Khi cần kiểm chứng, bật 1 chạm sang <strong>Toàn bàn 12 cung</strong> và dẫn
                nguồn cổ thư.
              </p>
            </article>
          </Tilt3DCard>

          <Tilt3DCard className="h-full rounded-xl" maxTiltDeg={4.5}>
            <article className="vm-sanctuary-preview-card flex flex-col h-full">
              <div className="vm-sanctuary-card-index">Bước 3</div>
              <h3 className="vm-sanctuary-card-title text-pretty">So vận 10 Đại Vận &amp; chọn năm</h3>
              <p className="vm-sanctuary-card-body text-pretty">
                Kéo thanh thời gian 100 năm để xem từng đại vận, lưu niên và 12 tháng Âm lịch; nghe
                lại cả chương bằng giọng đọc tiếng Việt ngay trong Tĩnh Thất.
              </p>
            </article>
          </Tilt3DCard>
        </div>
      </section>

      {/* Three Independent Classical Zi Wei Schools Showcase */}
      <ThreeSchoolsShowcase className="px-0 sm:px-0" />

      {/* Section 2: Interactive 12-Palace Preview + Editorial Proof */}
      <section
        data-testid="landing-preview-section"
        aria-labelledby="landing-preview-heading"
        className="vm-sanctuary-section"
      >
        <div className="vm-sanctuary-section-head">
          <p className="vm-sanctuary-section-kicker">Cấu trúc bản luận</p>
          <h2 id="landing-preview-heading" className="vm-sanctuary-section-title">
            Trải nghiệm bên trong một lá số
          </h2>
          <p className="vm-sanctuary-section-subtitle">
            Chạm thử bất kỳ cung nào trên bàn 12 cung mẫu bên dưới để thấy trục Tam Phương Tứ Chính
            và cách diễn giải đời thường — minh bạch căn cứ thay vì phán mơ hồ.
          </p>
        </div>

        {/* Interactive 4×4 Classical Astrolabe Preview */}
        <InteractiveAstrolabePreview />

        {/* Two complementary editorial proof columns */}
        <div className="vm-sanctuary-proof-pair">
          <Tilt3DCard className="h-full rounded-xl" maxTiltDeg={4.5}>
            <article className="vm-sanctuary-preview-card flex flex-col h-full">
              <div className="vm-sanctuary-card-index">01</div>
              <h3 className="vm-sanctuary-card-title text-pretty">Luận giải 6 chương sâu có dẫn nguồn</h3>
              <p className="vm-sanctuary-card-body text-pretty">
                Tách rõ điểm <strong>Cùng hướng</strong> và <strong>Khác hướng</strong> giữa Tử Vi với
                Bát Tự, phân biệt rõ sao tọa thủ với sao xung chiếu.
              </p>
              <div className="vm-sanctuary-excerpt-box mt-auto">
                <p className="vm-sanctuary-excerpt-meta text-pretty">
                  Cách cục chính: Cơ Nguyệt Đồng Lương · Sao cư Mệnh tách bạch sao mượn
                </p>
                <span className="vm-sanctuary-alignment-badge">Cùng hướng · Nhật chủ căn vượng</span>
                <p className="vm-sanctuary-excerpt-cite text-pretty">
                  Tử Vi Đẩu Số Tân Biên · Tử Bình Chân Thuyên
                </p>
              </div>
            </article>
          </Tilt3DCard>

          <Tilt3DCard className="h-full rounded-xl" maxTiltDeg={4.5}>
            <article className="vm-sanctuary-preview-card flex flex-col h-full">
              <div className="vm-sanctuary-card-index">02</div>
              <h3 className="vm-sanctuary-card-title text-pretty">Khảo giờ sinh, giữ chuẩn không bịa</h3>
              <p className="vm-sanctuary-card-body text-pretty">
                Chưa rõ giờ sinh, hệ thống vẫn luận đủ 3 trụ Năm · Tháng · Ngày và đối chiếu biến cố
                để thu hẹp khung giờ, không ép đoán mò.
              </p>
              <div className="vm-sanctuary-excerpt-box mt-auto">
                <div className="vm-sanctuary-pillar-row" aria-hidden="true">
                  {PILLAR_SPECIMEN.map((pillar) => (
                    <div
                      key={pillar.label}
                      data-optional={pillar.optional ? 'true' : undefined}
                    >
                      <span>{pillar.label}</span>
                      <strong>{pillar.value}</strong>
                    </div>
                  ))}
                </div>
                <p className="vm-sanctuary-excerpt-cite text-pretty">
                  Khảo giờ kiểm chứng · Không suy diễn vô căn cứ
                </p>
              </div>
            </article>
          </Tilt3DCard>
        </div>
      </section>

      {/* Section 3: Không Gian Công Cụ Đông Phương (5 Complementary Tools — Balanced Bento) */}
      <section
        data-testid="landing-tools-section"
        aria-labelledby="landing-tools-heading"
        className="vm-sanctuary-section"
      >
        <div className="vm-sanctuary-section-head">
          <p className="vm-sanctuary-section-kicker">Hệ sinh thái Khâm Thiên Giám</p>
          <h2 id="landing-tools-heading" className="vm-sanctuary-section-title">
            Công cụ bổ trợ theo cùng hồ sơ
          </h2>
          <p className="vm-sanctuary-section-subtitle">
            Mở nhanh từng công cụ chỉ với một chạm — dùng chung hồ sơ ngày sinh lưu cục bộ trên máy
            của bạn.
          </p>
        </div>

        <nav aria-label="Công cụ Đông Phương" className="vm-sanctuary-tools-grid vm-sanctuary-tools-grid--five">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Tilt3DCard key={tool.id} className="h-full rounded-[8px]">
                <button
                  type="button"
                  data-testid={tool.id}
                  className="vm-sanctuary-tool-card h-full"
                  onClick={tool.onClick}
                >
                  <span className="vm-sanctuary-tool-head">
                    <span className="vm-sanctuary-tool-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="vm-sanctuary-tool-arrow" aria-hidden="true">
                      <ArrowRight size={16} />
                    </span>
                  </span>
                  <span className="vm-sanctuary-tool-title">{tool.title}</span>
                  <span className="vm-sanctuary-tool-desc">{tool.desc}</span>
                </button>
              </Tilt3DCard>
            );
          })}
        </nav>

        {(onOpenQimen || onOpenWest) && (
          <div
            data-testid="landing-companion-tools"
            className={`mt-3.5 grid grid-cols-1 gap-3.5 ${onOpenQimen && onOpenWest ? 'sm:grid-cols-2' : ''}`}
          >
            {onOpenQimen && (
              <button
                type="button"
                data-testid="landing-tool-qimen"
                className="vm-sanctuary-tool-card"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onOpenQimen();
                }}
              >
                <span className="vm-sanctuary-tool-head">
                  <span className="vm-sanctuary-tool-icon" aria-hidden="true">
                    <LayoutGrid size={18} />
                  </span>
                  <span className="vm-sanctuary-tool-arrow" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                </span>
                <span className="vm-sanctuary-tool-title">Kỳ Môn Độn Giáp</span>
                <span className="vm-sanctuary-tool-desc">
                  Lập bàn Dương/Âm Độn Thời Gia Kỳ Môn theo Tiết Khí, đối chiếu Cửu Tinh, Bát Môn và Bát Thần.
                </span>
              </button>
            )}

            {onOpenWest && (
              <a
                href="/en/west"
                data-testid="landing-tool-west"
                className="vm-sanctuary-tool-card"
                onClick={(e) => {
                  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  sacredAudio.playWoodblockTap();
                  onOpenWest();
                }}
              >
                <span className="vm-sanctuary-tool-head">
                  <span className="vm-sanctuary-tool-icon" aria-hidden="true">
                    <Globe size={18} />
                  </span>
                  <span className="vm-sanctuary-tool-arrow" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                </span>
                <span className="vm-sanctuary-tool-title">Tây Phương &amp; Vedic</span>
                <span className="vm-sanctuary-tool-desc">
                  Bản đồ sao Chiêm tinh Tây phương chuẩn lịch thiên văn, Hành Tinh Quá Cảnh, Hợp Bàn và Jyotish Vedic.
                </span>
              </a>
            )}
          </div>
        )}
      </section>

      {/* Developer & Privacy Footer Strip */}
      <div className="vm-sanctuary-dev-strip">
        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
          Miễn phí · Hồ sơ lưu cục bộ trên trình duyệt của bạn
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="landing-copy-mcp-btn"
            aria-label={copiedMcp ? 'Đã sao chép lệnh MCP' : 'Sao chép lệnh npx -y sovana-mcp'}
            onClick={() => void handleCopyMcp()}
            className="vm-sanctuary-copy-btn"
          >
            <span className="truncate">npx -y sovana-mcp</span>
            {copiedMcp ? (
              <Check size={14} aria-hidden="true" className="shrink-0 text-[var(--jade-ink)]" />
            ) : (
              <Copy size={14} aria-hidden="true" className="shrink-0" />
            )}
          </button>

          <a
            href="/agents"
            onClick={(e) => {
              if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              sacredAudio.playWoodblockTap();
              onOpenAgents();
            }}
            className="vm-sanctuary-dev-link"
          >
            Hướng dẫn MCP
          </a>

          <a
            href="/guides"
            className="vm-sanctuary-dev-link"
          >
            Thư viện học thuật
          </a>

          <a
            href="/skill.md"
            target="_blank"
            rel="noopener noreferrer"
            className="vm-sanctuary-dev-link"
          >
            API cho AI Agents
          </a>
        </div>
      </div>
    </div>
  );
}
