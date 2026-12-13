import { lazy, Suspense } from 'react';
import {
  BookOpenCheck,
  Bot,
  Compass,
  FolderHeart,
  HeartHandshake,
  Moon,
  Sun,
} from 'lucide-react';
import { openFeedbackModal } from '../components/FeedbackWidget';
import { ImperialAtmosphere } from '../components/studio/ImperialAtmosphere';
import { LandingPage } from '../components/studio/LandingPage';
import { ReadingPrefsPopover } from '../components/studio/ReadingPrefsPopover';
import { SacredAudioPopover } from '../components/studio/SacredAudioPopover';
import { WorldSwitcher } from '../components/WorldSwitcher';
import type { ReadingPrefs } from '../lib/readingPrefs';
import { sacredAudio } from '../lib/sacredAudio';
import type { SacredTheme } from '../lib/theme';
import type { BirthProfileState } from '../lib/urlState';
import type { FiveElementVi, WebFullBundle } from '../types/viewModels';

const AgentsGuidePage = lazy(() =>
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
  onUpdateProfile,
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
}: EastLandingShellProps) {
  return (
    <div className="vm-app-shell relative">
      <ImperialAtmosphere variant="landing" />
      {/* Single-Row Ceremonial Header — Zero Vibecode Pills */}
      <header className="vm-clean-header relative z-40">
        <div className="vm-clean-header-inner">
          <a
            href="/"
            className="vm-brand shrink-0"
            style={{ textDecoration: 'none', minHeight: '44px' }}
            onClick={(e) => {
              e.preventDefault();
              if (isAgentsRoute) {
                onNavigateHome();
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <span
              className="vm-topic-seal"
              lang="zh-Hant"
              style={{ width: '30px', height: '30px', fontSize: '0.95rem', boxShadow: 'var(--brand-mark-glow)' }}
            >
              命
            </span>
            <span className="vm-brand-title" style={{ fontSize: '1.08rem', whiteSpace: 'nowrap', letterSpacing: '0.03em' }}>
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

          <div className="vm-clean-header-actions">
            <WorldSwitcher
              activeWorld="east"
              onSelectEast={onNavigateHome}
              onSelectWest={onOpenWest}
              compact
            />

            <SacredAudioPopover
              audioPlaying={audioPlaying}
              onToggleAudio={onToggleAudio}
              userElement={audioUserElement}
              triggerVariant="rail"
              side="bottom"
              align="end"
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
              className="vm-btn vm-btn-sm vm-header-action-btn"
              style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0 }}
              aria-pressed={theme === 'son-mai'}
              aria-label={
                theme === 'hoang-giay'
                  ? 'Chuyển sang giao diện tối (Sơn Mài)'
                  : 'Chuyển sang giao diện giấy sáng (Hoàng Giấy)'
              }
              onClick={onToggleTheme}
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

            {hasCast && bundle && !isAgentsRoute && (
              <button
                type="button"
                className="vm-btn vm-btn-sm vm-header-desktop-only"
                style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
                aria-label="Hợp bàn 2 lá số"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onOpenHopBan();
                }}
              >
                <HeartHandshake size={16} aria-hidden="true" />
                <span>Hợp bàn</span>
              </button>
            )}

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
              href="/agents"
              data-testid="header-agents-link"
              className={`vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only ${isAgentsRoute ? 'vm-btn-ink' : ''}`}
              style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0, textDecoration: 'none' }}
              aria-label="Hướng dẫn cho AI Agents và MCP"
              aria-current={isAgentsRoute ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (isAgentsRoute) {
                  onNavigateHome();
                } else {
                  onOpenAgents();
                }
              }}
            >
              <Bot size={16} aria-hidden="true" />
              <span className="vm-header-desktop-only">AI Agents</span>
            </a>

            <a
              href="https://github.com/sovana-lab"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="header-github-link"
              className="vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only"
              style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0, textDecoration: 'none' }}
              aria-label="Sovana Lab trên GitHub"
              title="Sovana Lab trên GitHub (AGPL-3.0)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <main className="vm-main-container relative z-10" id="top">
        {isAgentsRoute ? (
          <Suspense
            fallback={
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                Đang tải hướng dẫn AI Agents…
              </div>
            }
          >
            <AgentsGuidePage onBack={onNavigateHome} />
          </Suspense>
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
            onOpenGieoQue={onOpenGieoQue}
            onOpenTrachNhat={onOpenTrachNhat}
            onOpenAgents={onOpenAgents}
          />
        )}

        {/* Grounded Footer */}
        <footer
          className="vm-footer"
          style={{
            marginTop: '2.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-fine)',
            textAlign: 'center',
            fontSize: '0.84rem',
            color: 'var(--ink-muted)',
            lineHeight: 1.6,
          }}
        >
          <div>
            <strong>VẬN MỆNH™</strong> · Miễn phí 100% · Mã nguồn mở AGPL-3.0 · Tác giả:{' '}
            <strong>Nguyễn Thanh Thế</strong> (Sovana Lab™) · Không lưu dữ liệu cá nhân.
          </div>
          <div className="font-classical" style={{ marginTop: '0.25rem', color: 'var(--ink-secondary)' }}>
            Biết mệnh để tu tâm · Hiểu thời để giữ mình
          </div>
          <div style={{ marginTop: '0.25rem' }}>
            <Compass size={13} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} aria-hidden="true" />
            Lịch thiên văn chuẩn mực · Giờ Mặt Trời thật · Tử Vi Nam Phái · Toàn Thư · Tứ Trụ Bát Tự · Chu Dịch Lục Hào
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
              href="/agents"
              className="vm-btn vm-btn-sm"
              style={{ minHeight: '44px', textDecoration: 'none' }}
              onClick={(e) => {
                e.preventDefault();
                onOpenAgents();
              }}
            >
              <Bot size={14} aria-hidden="true" />
              <span>Hướng dẫn AI Agents (/agents)</span>
            </a>
            <a
              href="/skill.md"
              target="_blank"
              rel="noopener noreferrer"
              className="vm-btn vm-btn-sm"
              style={{ minHeight: '44px', textDecoration: 'none' }}
            >
              <span>API cho AI Agents (/skill.md)</span>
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
      </main>
    </div>
  );
}
