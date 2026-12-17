import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SavedProfilesModal,
  formatSavedProfileHourStatus,
} from '../src/components/SavedProfilesModal';
import {
  buildStoryCaptionVi,
} from '../src/components/StoryInsightCardModal';
import { LandingPage, type LandingPageProps } from '../src/components/studio/LandingPage';
import { ShareChartDialog } from '../src/components/studio/ShareChartDialog';
import { EastLandingShell, type EastLandingShellProps } from '../src/east/EastLandingShell';
import { buildDailyPersonalBriefing } from '../src/lib/dailyBriefing';
import { DEFAULT_READING_PREFS } from '../src/lib/readingPrefs';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('1024px') ? isDesktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function makeSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'syn-profile-1',
    fullName: 'Trần Minh Quang',
    gender: 'male',
    year: 1993,
    month: 4,
    day: 14,
    hour: 8,
    minute: 20,
    hourOrigin: 'entered',
    hourCertaintyMode: 'EXACT_TIME',
    hasBirthDate: true,
    hasBirthTime: true,
    birthLocation: 'Đà Nẵng',
    ...overrides,
  };
}

function makeLandingProps(overrides: Partial<LandingPageProps> = {}): LandingPageProps {
  return {
    profile: makeSyntheticProfile({ fullName: 'Hồ Sơ Mẫu' }),
    temporal: null,
    isLunarDivergentVnCn: false,
    hasCast: false,
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenAgents: vi.fn(),
    ...overrides,
  };
}

function makeLandingShellProps(overrides: Partial<EastLandingShellProps> = {}): EastLandingShellProps {
  return {
    isAgentsRoute: false,
    theme: 'son-mai',
    audioPlaying: false,
    audioUserElement: null,
    readingPrefs: { ...DEFAULT_READING_PREFS },
    savedProfilesCount: 2,
    hasCast: false,
    hasRealBirthDate: false,
    bundle: null,
    profile: makeSyntheticProfile({ fullName: 'Hồ Sơ Mẫu' }),
    isLunarDivergentVnCn: false,
    onChangeReadingPrefs: vi.fn(),
    onToggleTheme: vi.fn(),
    onToggleAudio: vi.fn(),
    onNavigateHome: vi.fn(),
    onOpenWest: vi.fn(),
    onOpenAgents: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenMethodology: vi.fn(),
    onOpenGieoQue: vi.fn(),
    onOpenTrachNhat: vi.fn(),
    onOpenQimen: vi.fn(),
    onOpenAskExpert: vi.fn(),
    onStartNewChart: vi.fn(),
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Track VM-5: Unified Share/Export Hub, SavedProfilesModal & Landing Polish', () => {
  describe('1. ShareChartDialog — Unified Export & Share Hub', () => {
    it('unifies privacy mask, private link, AI Thầy Số (<4KB), full text dossier, poster PNG/SVG, and print A4 with backward-compatible accessible names', () => {
      mockViewport(true);
      const onToggleShareMask = vi.fn();
      const onCopyShareUrl = vi.fn();
      const onCopyTextDossier = vi.fn();
      const onCopyAiPrompt = vi.fn();
      const onOpenPoster = vi.fn();
      const onPrint = vi.fn();

      const { rerender } = render(
        <ShareChartDialog
          open={true}
          onOpenChange={vi.fn()}
          shareUrl="https://vanmenh.example/vi/east#y=1993&m=4&d=14"
          shareMaskName={false}
          copiedUrlToast={false}
          copiedDossierToast={false}
          onToggleShareMask={onToggleShareMask}
          onCopyShareUrl={onCopyShareUrl}
          onCopyTextDossier={onCopyTextDossier}
          onCopyAiPrompt={onCopyAiPrompt}
          onOpenPoster={onOpenPoster}
          onPrint={onPrint}
        />,
      );

      const dialog = screen.getByTestId('share-chart-dialog');
      expect(dialog.textContent).toContain('Ẩn họ tên thật khi chia sẻ & xuất AI');
      expect(dialog.textContent).toContain('Sao chép liên kết riêng tư');
      expect(dialog.textContent).toContain('Sao chép cho AI Thầy Số (Markdown < 4KB)');
      expect(dialog.textContent).toContain('Sao chép văn bản hồ sơ đầy đủ');
      expect(dialog.textContent).toContain('Lưu Ảnh Lá Số (PNG/SVG)');
      expect(dialog.textContent).toContain('In ấn bản đầy đủ');
      expect(dialog.textContent).not.toContain('#hash');

      // Toggle privacy checkbox
      const maskCheckbox = screen.getByTestId('share-mask-name-checkbox') as HTMLInputElement;
      expect(maskCheckbox.checked).toBe(false);
      fireEvent.click(maskCheckbox);
      expect(onToggleShareMask).toHaveBeenCalledWith(true);

      // Copy private link
      fireEvent.click(screen.getByTestId('share-copy-url-btn'));
      expect(onCopyShareUrl).toHaveBeenCalledTimes(1);

      // Copy AI prompt (exact accessible name preserved for backward compat)
      fireEvent.click(screen.getByRole('button', { name: 'Sao chép cho AI' }));
      expect(onCopyAiPrompt).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('share-copy-ai-btn').textContent).toContain('Đã sao chép cho AI');

      // Copy text dossier
      fireEvent.click(screen.getByTestId('share-copy-txt-btn'));
      expect(onCopyTextDossier).toHaveBeenCalledTimes(1);

      // Optional poster & print triggers
      fireEvent.click(screen.getByRole('button', { name: 'Tạo ảnh lá số' }));
      expect(onOpenPoster).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('button', { name: 'In lá số' }));
      expect(onPrint).toHaveBeenCalledTimes(1);

      // Rerender with shareMaskName=true and toast states
      rerender(
        <ShareChartDialog
          open={true}
          onOpenChange={vi.fn()}
          shareUrl="https://vanmenh.example/vi/east#y=1993&m=4&d=14&mask=1"
          shareMaskName={true}
          copiedUrlToast={true}
          copiedDossierToast={true}
          onToggleShareMask={onToggleShareMask}
          onCopyShareUrl={onCopyShareUrl}
          onCopyTextDossier={onCopyTextDossier}
        />,
      );

      expect(screen.getByTestId('share-copy-url-btn').textContent).toContain('Đã sao chép liên kết');
      expect(screen.getByTestId('share-copy-txt-btn').textContent).toContain('Đã sao chép văn bản');
      // Optional actions omitted cleanly when callbacks are absent
      expect(screen.queryByTestId('share-copy-ai-btn')).toBeNull();
      expect(screen.queryByTestId('share-open-poster-btn')).toBeNull();
      expect(screen.queryByTestId('share-print-btn')).toBeNull();
    });
  });

  describe('2. SavedProfilesModal — Metadata, 1-Click Open/Compare & 2-Step Delete Confirmation', () => {
    it('displays accurate solar/lunar dates, hour status without fake clock, gender, location, supports onCompareWith, and enforces 2-step delete confirmation with >= 44px targets', () => {
      const exactProfile = makeSyntheticProfile({
        id: 'p-exact',
        fullName: 'Lê Thanh Hằng',
        gender: 'female',
        year: 1995,
        month: 8,
        day: 22,
        hour: 15,
        minute: 40,
        hourOrigin: 'entered',
        birthLocation: 'Huế',
      });
      const unknownHourProfile = makeSyntheticProfile({
        id: 'p-unknown',
        fullName: 'Phạm Đức Anh',
        gender: 'male',
        inputCalendarType: 'lunar',
        year: 1991,
        month: 3,
        day: 5,
        lunarYear: 1991,
        lunarMonth: 1,
        lunarDay: 19,
        lunarIsLeapMonth: false,
        hasBirthTime: false,
        hourCertaintyMode: 'UNKNOWN',
        hourOrigin: undefined,
        lockedShichenBranch: null,
        hour: 12,
        minute: 0,
        birthLocation: 'Cần Thơ',
      });

      const onLoadProfile = vi.fn();
      const onCompareWith = vi.fn();
      const onDeleteProfile = vi.fn();
      const onClose = vi.fn();

      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <SavedProfilesModal
              isOpen={true}
              savedProfiles={[exactProfile, unknownHourProfile]}
              currentProfile={exactProfile}
              onSaveCurrent={vi.fn()}
              onLoadProfile={onLoadProfile}
              onCompareWith={onCompareWith}
              onDeleteProfile={onDeleteProfile}
              onClose={onClose}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      // Exact clock profile metadata
      const exactRow = screen.getByTestId('saved-profile-row-p-exact');
      expect(exactRow.textContent).toContain('Lê Thanh Hằng');
      expect(exactRow.textContent).toContain('Nữ');
      expect(exactRow.textContent).toContain('DL 22/8/1995');
      expect(exactRow.textContent).toContain('15:40');
      expect(exactRow.textContent).toContain('Giờ do bạn nhập');
      expect(exactRow.textContent).toContain('Huế');

      // Unknown hour profile MUST NOT display a fabricated 12:00 clock
      const unknownRow = screen.getByTestId('saved-profile-row-p-unknown');
      expect(unknownRow.textContent).toContain('Phạm Đức Anh');
      expect(unknownRow.textContent).toContain('Nam');
      expect(unknownRow.textContent).toContain('DL 5/3/1991 · ÂL 19/1/1991');
      expect(unknownRow.textContent).toContain('Chưa rõ giờ sinh');
      expect(unknownRow.textContent).not.toContain('12:00');
      expect(unknownRow.textContent).toContain('Cần Thơ');
      expect(formatSavedProfileHourStatus(unknownHourProfile)).toBe('Chưa rõ giờ sinh');

      // 1-click Mở lá số
      const loadBtn = within(exactRow).getByTestId('saved-profile-load-btn');
      expect(loadBtn.style.minHeight).toBe('44px');
      expect(loadBtn.textContent).toContain('Mở lá số');
      fireEvent.click(loadBtn);
      expect(onLoadProfile).toHaveBeenCalledWith(exactProfile);
      expect(onClose).toHaveBeenCalledTimes(1);

      // 1-click Hợp bàn via onCompareWith prop
      const compareBtn = within(unknownRow).getByTestId('saved-profile-hopban-btn');
      expect(compareBtn.style.minHeight).toBe('44px');
      fireEvent.click(compareBtn);
      expect(onCompareWith).toHaveBeenCalledWith(unknownHourProfile);
      expect(onClose).toHaveBeenCalledTimes(2);

      // 2-step delete confirmation: first tap opens confirm bar, does NOT delete yet
      const deleteBtn = screen.getByTestId('saved-profile-delete-btn-p-unknown');
      expect(deleteBtn.style.minHeight).toBe('44px');
      fireEvent.click(deleteBtn);
      expect(onDeleteProfile).not.toHaveBeenCalled();

      // Cancel aborts deletion cleanly
      const cancelBtn = screen.getByTestId('saved-profile-cancel-delete-btn-p-unknown');
      expect(cancelBtn.style.minHeight).toBe('44px');
      fireEvent.click(cancelBtn);
      expect(onDeleteProfile).not.toHaveBeenCalled();
      expect(screen.queryByTestId('saved-profile-delete-confirm-p-unknown')).toBeNull();

      // Second attempt -> Confirm deletes cleanly
      fireEvent.click(screen.getByTestId('saved-profile-delete-btn-p-unknown'));
      const confirmBtn = screen.getByTestId('saved-profile-confirm-delete-btn-p-unknown');
      expect(confirmBtn.style.minHeight).toBe('44px');
      fireEvent.click(confirmBtn);
      expect(onDeleteProfile).toHaveBeenCalledTimes(1);
      expect(onDeleteProfile).toHaveBeenCalledWith('p-unknown');
    });
  });

  describe('3. EastLandingShell & LandingPage — West Shortcut, Cast Resume Bar & Zero Sparkles', () => {
    it('wires EastLandingShell onOpenWest into header, footer, and LandingPage companion card without Compass or Sparkles', () => {
      const props = makeLandingShellProps();
      render(<EastLandingShell {...props} />);

      const headerWest = within(screen.getByRole('banner')).getByTestId('header-west-link');
      expect(headerWest.getAttribute('href')).toBe('/en/west');
      fireEvent.click(headerWest);
      expect(props.onOpenWest).toHaveBeenCalledTimes(1);

      const footerWest = within(screen.getByRole('contentinfo')).getByTestId('footer-west-link');
      expect(footerWest.textContent).toContain('Tây Phương & Vedic');
      fireEvent.click(footerWest);
      expect(props.onOpenWest).toHaveBeenCalledTimes(2);

      const landingWest = screen.getByTestId('landing-tool-west');
      fireEvent.click(landingWest);
      expect(props.onOpenWest).toHaveBeenCalledTimes(3);

      const landingQimen = screen.getByTestId('landing-tool-qimen');
      fireEvent.click(landingQimen);
      expect(props.onOpenQimen).toHaveBeenCalledTimes(1);
    });

    it('renders cast-user top "Tiếp tục xem lá số hiện tại" banner and quick tools without breaking edit mode invariants', () => {
      const onCloseTray = vi.fn();
      const onOpenQimen = vi.fn();
      const onOpenWest = vi.fn();
      const onOpenSavedProfiles = vi.fn();

      render(
        <LandingPage
          {...makeLandingProps({
            hasCast: true,
            onCloseTray,
            onOpenQimen,
            onOpenWest,
            onOpenSavedProfiles,
            savedProfilesCount: 3,
          })}
        />,
      );

      expect(screen.queryByTestId('landing-preview-section')).toBeNull();
      expect(screen.queryByTestId('landing-tools-section')).toBeNull();

      const continueBtn = screen.getByTestId('landing-continue-chart-btn');
      expect(continueBtn.textContent).toContain('Tiếp tục xem lá số hiện tại');
      fireEvent.click(continueBtn);
      expect(onCloseTray).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByTestId('landing-cast-tool-qimen'));
      expect(onOpenQimen).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByTestId('landing-cast-tool-west'));
      expect(onOpenWest).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByTestId('landing-cast-tool-saved'));
      expect(onOpenSavedProfiles).toHaveBeenCalledTimes(1);
    });

    it('keeps all VM-5 owned files free of Sparkles icons and tacky ✨/🔮 emojis', () => {
      const ownedFiles = [
        'src/components/studio/ShareChartDialog.tsx',
        'src/components/SavedProfilesModal.tsx',
        'src/components/RetinaPosterModal.tsx',
        'src/components/StoryInsightCardModal.tsx',
        'src/components/PrintFullDossier.tsx',
        'src/components/studio/LandingPage.tsx',
        'src/east/EastLandingShell.tsx',
      ];
      for (const relPath of ownedFiles) {
        const src = readFileSync(resolve(process.cwd(), relPath), 'utf8');
        expect(src, `${relPath} must not import or use Sparkles`).not.toContain('Sparkles');
        expect(src, `${relPath} must not contain ✨`).not.toContain('✨');
        expect(src, `${relPath} must not contain 🔮`).not.toContain('🔮');
      }

      const bundle = createMockBundle('saigon-1968');
      const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));
      const caption = buildStoryCaptionVi({
        bundle,
        briefing,
        profileName: 'Trần Minh Quang',
        maskIdentity: false,
      });
      expect(caption.split('\n')).toHaveLength(4);
      expect(caption).not.toContain('✨');
      expect(caption).not.toContain('🔮');
    });
  });
});
