import { Suspense, useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Bot,
  FolderHeart,
  Globe,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary';
import { openFeedbackModal, registerFooterFeedbackTrigger } from '../components/feedbackBus';
import '../styles/landing-sanctuary.css';
import { ImperialAtmosphere } from '../components/studio/ImperialAtmosphere';
import { LandingPage } from '../components/studio/LandingPage';
import { ReadingPrefsPopover } from '../components/studio/ReadingPrefsPopover';
import { SacredAudioPopover } from '../components/studio/SacredAudioPopover';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import type { ReadingPrefs } from '../lib/readingPrefs';
import { sacredAudio } from '../lib/sacredAudio';
import { scrollWithReducedMotion } from '../lib/scroll';
import type { SacredTheme } from '../lib/theme';
import type { BirthProfileState } from '../lib/urlState';
import type { FiveElementVi, WebFullBundle } from '../types/viewModels';

const AgentsGuidePage = lazyWithRetry(() =>
  import('../components/AgentsGuidePage').then((m) => ({ default: m.AgentsGuidePage })),
);

export interface EastLandingShellProps {
  isAgentsRoute: boolean;
  theme: SacredTheme;
  audioPlaying: boolean;
  audioUserElement: FiveElementVi | null;
  readingPrefs: ReadingPrefs;
  savedProfilesCount: number;
  hasCast: boolean;
  hasRealBirthDate: boolean;
  bundle: WebFullBundle | null;
  profile: BirthProfileState;
  isLunarDivergentVnCn: boolean;
  onChangeReadingPrefs: (prefs: ReadingPrefs) => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onNavigateHome: () => void;
  onOpenWest: () => void;
  onOpenAgents: () => void;
  onOpenStudio: (demo?: boolean) => void;
  onOpenSavedProfiles: () => void;
  onOpenHopBan: () => void;
  onOpenMethodology: () => void;
  onOpenGieoQue: () => void;
  onOpenTrachNhat?: () => void;
  onOpenQimen?: () => void;
  onOpenAskExpert?: () => void;
  onStartNewChart?: () => void;
  onOpenScanChart?: () => void;
  onReplayIntro?: () => void;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onSelectPreset: (presetProfile: BirthProfileState) => void;
  onResetBlank: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
}

export function EastLandingShell({
  isAgentsRoute,
  theme,
  audioPlaying,
  audioUserElement,
  readingPrefs,
  savedProfilesCount,
  hasCast,
  hasRealBirthDate,
  bundle,
  profile,
  isLunarDivergentVnCn,
  onChangeReadingPrefs,
  onToggleTheme,
  onToggleAudio,
  onNavigateHome,
  onOpenWest,
  onOpenAgents,
  onOpenStudio,
  onOpenSavedProfiles,
  onOpenHopBan,
  onOpenMethodology,
  onOpenGieoQue,
  onOpenTrachNhat,
  onOpenQimen,
  onOpenAskExpert,
  onStartNewChart,
  onOpenScanChart,
  onReplayIntro,
  onUpdateProfile,
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
}: EastLandingShellProps) {
  const [suppressThemeHover, setSuppressThemeHover] = useState(false);

  useEffect(() => registerFooterFeedbackTrigger(), []);

  return (
    <div className="vm-app-shell vm-landing-shell relative">
      <ImperialAtmosphere variant="landing" />
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:border focus:border-[var(--border-strong)] focus:bg-[var(--bg-surface)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--ink-deep)] focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-[var(--focus-ring-ink)]"
      >
        Bỏ qua tới nội dung chính
      </a>
      {/* Single-Row 52px Ceremonial Header across 360px–1440px */}
      <header className="vm-clean-header vm-landing-header relative z-40">
        <div className="vm-clean-header-inner">
          <a
            href="/"
            className="vm-brand shrink-0"
            onClick={(e) => {
              e.preventDefault();
              if (isAgentsRoute) {
                onNavigateHome();
              } else {
                scrollWithReducedMotion(window, { top: 0 });
              }
            }}
          >
            <span className="vm-topic-seal" lang="zh-Hant">
              命
            </span>
            <span className="vm-brand-title">
              VẬN MỆNH
            </span>
            <span
              aria-hidden="true"
              className="hidden xl:inline-block h-4 w-px bg-[var(--border-strong)] mx-1"
            />
            <span className="hidden xl:inline text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--astral-gold-ink)] whitespace-nowrap">
              Khâm Thiên Giám
            </span>
          </a>

          <nav className="vm-clean-header-actions" aria-label="Điều hướng và tiện ích">
            <SacredAudioPopover
              triggerVariant="header"
              audioPlaying={audioPlaying}
              onToggleAudio={onToggleAudio}
              userElement={audioUserElement}
              side="bottom"
              align="end"
              className="vm-landing-audio-trigger"
            />

            <ReadingPrefsPopover
              prefs={readingPrefs}
              onChange={onChangeReadingPrefs}
              side="bottom"
              align="end"
              className="vm-btn vm-btn-sm vm-header-action-btn"
            />

            <button
              type="button"
              data-testid="global-theme-toggle"
              className="vm-header-action-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-transparent bg-transparent text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                flexShrink: 0,
                ...(suppressThemeHover
                  ? { backgroundColor: 'transparent', borderColor: 'transparent' }
                  : undefined),
              }}
              aria-pressed={theme === 'son-mai'}
              aria-label={
                theme === 'hoang-giay'
                  ? 'Chuyển sang giao diện tối (Sơn Mài)'
                  : 'Chuyển sang giao diện giấy sáng (Hoàng Giấy)'
              }
              onClick={() => {
                setSuppressThemeHover(true);
                onToggleTheme();
              }}
              onPointerLeave={() => {
                if (suppressThemeHover) setSuppressThemeHover(false);
              }}
              onMouseLeave={() => {
                if (suppressThemeHover) setSuppressThemeHover(false);
              }}
              onBlur={() => {
                if (suppressThemeHover) setSuppressThemeHover(false);
              }}
            >
              {theme === 'hoang-giay' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="vm-btn vm-btn-sm vm-header-action-btn"
              style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
              aria-label={`Hồ sơ đã lưu (${savedProfilesCount})`}
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onOpenSavedProfiles();
              }}
            >
              <FolderHeart size={16} aria-hidden="true" />
              <span className="vm-header-desktop-only">Đã lưu</span>
              <span className="max-[419px]:hidden">({savedProfilesCount})</span>
            </button>

            <a
              href="/en/west"
              data-testid="header-west-link"
              className="vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only"
              style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0, textDecoration: 'none' }}
              aria-label="Mở không gian Tây Phương và Vedic"
              onClick={(e) => {
                if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                sacredAudio.playWoodblockTap();
                onOpenWest();
              }}
            >
              <Globe size={16} aria-hidden="true" />
              <span className="vm-header-desktop-only">Tây Phương</span>
            </a>

            <a
              href="/agents"
              data-testid="header-agents-link"
              className={`vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only${isAgentsRoute ? ' vm-btn-ink' : ''}`}
              style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0, textDecoration: 'none' }}
              aria-label="Hướng dẫn tích hợp AI Agents và MCP"
              aria-current={isAgentsRoute ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                sacredAudio.playWoodblockTap();
                onOpenAgents();
              }}
            >
              <Bot size={16} aria-hidden="true" />
              <span className="vm-header-desktop-only">AI Agents</span>
            </a>

            <button
              type="button"
              data-testid="header-methodology-btn"
              className="vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only"
              style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
              aria-label="Phương pháp luận & Kiểm chứng Học thuật"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onOpenMethodology();
              }}
            >
              <BookOpenCheck size={16} aria-hidden="true" />
              <span className="vm-header-desktop-only">Phương pháp</span>
            </button>

            <a
              href="https://github.com/sovana-lab"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="header-github-link"
              className="vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only"
              style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0, textDecoration: 'none' }}
              aria-label="Sovana Lab trên GitHub"
              title="Sovana Lab trên GitHub (Apache-2.0)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
            </a>
          </nav>
        </div>
      </header>

      <main className="vm-main-container relative z-10" id="top">
        {isAgentsRoute ? (
          <ChunkErrorBoundary fallbackTitle="Không thể tải hướng dẫn AI Agents">
            <Suspense
              fallback={
                <div
                  role="status"
                  aria-live="polite"
                  style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}
                >
                  Đang tải hướng dẫn AI Agents…
                </div>
              }
            >
              <AgentsGuidePage onBack={onNavigateHome} />
            </Suspense>
          </ChunkErrorBoundary>
        ) : (
          <LandingPage
            profile={profile}
            temporal={hasRealBirthDate ? (bundle?.temporal ?? null) : null}
            isLunarDivergentVnCn={hasRealBirthDate && isLunarDivergentVnCn}
            hasCast={hasCast && hasRealBirthDate}
            onCloseTray={
              hasCast && hasRealBirthDate ? () => onOpenStudio(false) : undefined
            }
            onUpdateProfile={onUpdateProfile}
            onSelectPreset={onSelectPreset}
            onResetBlank={onResetBlank}
            onProceedStep2={onProceedStep2}
            onSkipToStep3={onSkipToStep3}
            onOpenStudio={onOpenStudio}
            onOpenAgents={onOpenAgents}
            onStartNewChart={onStartNewChart}
            onOpenScanChart={onOpenScanChart}
            onOpenGieoQue={onOpenGieoQue}
            onOpenTrachNhat={onOpenTrachNhat}
            onOpenQimen={onOpenQimen}
            onOpenWest={onOpenWest}
            onOpenHopBan={onOpenHopBan}
            onOpenAskExpert={onOpenAskExpert}
            onOpenSavedProfiles={onOpenSavedProfiles}
            savedProfilesCount={savedProfilesCount}
          />
        )}
      </main>

      {/* Grounded Footer — top-level contentinfo landmark */}
      <footer
        className="vm-footer relative z-10"
        style={{
          maxWidth: '1240px',
          margin: '2.5rem auto 0',
          padding: '1rem 1rem 2rem',
          borderTop: '1px solid var(--border-fine)',
          textAlign: 'center',
          fontSize: '0.84rem',
          color: 'var(--ink-muted)',
          lineHeight: 1.6,
        }}
      >
        <div>
          <strong>VẬN MỆNH™</strong> · Miễn phí 100% · Mã nguồn mở Apache-2.0 · Tác giả:{' '}
          <strong>Nguyễn Thanh Thế</strong> (Sovana Lab™) · Không lưu dữ liệu cá nhân.
        </div>
        <div className="font-classical" style={{ marginTop: '0.25rem', color: 'var(--ink-secondary)' }}>
          Biết mệnh để tu tâm · Hiểu thời để giữ mình
        </div>
        <div style={{ marginTop: '0.25rem' }}>
          Lịch thiên văn chuẩn mực · Giờ Mặt Trời thật · Tử Vi Nam Phái · Toàn Thư · Tứ Trụ Bát Tự
        </div>
        <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            data-testid="footer-methodology-btn"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenMethodology();
            }}
          >
            <BookOpenCheck size={14} aria-hidden="true" />
            <span>Phương pháp luận &amp; Kiểm chứng</span>
          </button>
          <a
            href="/en/west"
            data-testid="footer-west-link"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px', textDecoration: 'none' }}
            onClick={(e) => {
              if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              sacredAudio.playWoodblockTap();
              onOpenWest();
            }}
          >
            <Globe size={14} aria-hidden="true" />
            <span>Tây Phương &amp; Vedic</span>
          </a>
          <a
            href="https://github.com/sovana-lab/sovana"
            target="_blank"
            rel="noopener noreferrer"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px', textDecoration: 'none' }}
          >
            <span>GitHub: sovana</span>
          </a>
          {!isAgentsRoute && onReplayIntro && (
            <button
              type="button"
              data-testid="footer-replay-intro-btn"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onReplayIntro();
              }}
              className="vm-btn vm-btn-sm"
              style={{ minHeight: '44px' }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Xem lại mở màn</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openFeedbackModal()}
            data-testid="footer-feedback-link"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px' }}
          >
            <span>Góp ý / Báo lỗi</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
