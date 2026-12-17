/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../src/components/HopBanModal';
import { HopBanWorkspace } from '../src/components/HopBanWorkspace';
import { ExtendedToolsTab } from '../src/components/expert/ExtendedToolsTab';
import { StudioShell, type StudioWorkspaceView } from '../src/components/studio/StudioShell';
import { EastApp } from '../src/east/EastApp';
import * as apiClient from '../src/lib/apiClient';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('min-width: 1024px') ? isDesktop : false,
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
    id: 'synth-a-1992',
    fullName: 'Lê Minh Khôi',
    gender: 'male',
    year: 1992,
    month: 5,
    day: 14,
    hour: 9,
    minute: 30,
    inputCalendarType: 'solar',
    hourCertaintyMode: 'EXACT_TIME',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
    targetYear: 2026,
    ...overrides,
  };
}

function makeSyntheticPartner(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return makeSyntheticProfile({
    id: 'synth-b-1994',
    fullName: 'Phạm Ngọc Hân',
    gender: 'female',
    year: 1994,
    month: 11,
    day: 20,
    hour: 15,
    minute: 15,
    birthLocation: 'Đà Nẵng',
    currentLocation: 'Đà Nẵng',
    ...overrides,
  });
}

function makeMockSynastryReport() {
  const makeEval = (
    mode: 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI' | 'BAN_BE_DONG_NGHIEP',
    score: number,
    headlineVi: string,
  ) => ({
    mode,
    modeLabelVi: mode,
    totalScore: score,
    starRating: 4,
    ratingLabelVi: 'Tương Đắc Bền Vững',
    bondType: 'SONG_LOC_GIAO_DUYEN',
    bondTypeLabelVi: 'Song Lộc Khoa Tương Sinh',
    headlineVi,
    pillars: [
      {
        id: 'bazi_ngu_hanh_dung_than',
        titleVi: 'Bổ Trợ Dụng Thần & Ngũ Hành Bát Tự',
        score: 17,
        maxScore: 20,
        verdictVi: 'Bổ trợ rất tốt',
        highlightsVi: [
          'Thiên Hợp Địa Hợp trụ ngày giúp đôi bên thấu hiểu tự nhiên.',
          'Dụng Thần Thủy – Mộc bổ trợ hai chiều rất rõ.',
        ],
        cautionsVi: ['Chú ý cục bộ Tam Hình ở chi giờ khi bàn chuyện gấp.'],
      },
    ],
    strengthsVi: ['Thiên Hợp Địa Hợp trụ ngày giúp đôi bên thấu hiểu tự nhiên.'],
    frictionPointsVi: ['Chú ý cục bộ Tam Hình ở chi giờ khi bàn chuyện gấp.'],
    actionableAdviceVi: ['Phân vai rõ ràng theo thế mạnh từng người.'],
    bestTimingHintVi: 'Thuận lợi nhất từ quý 2 đến cuối năm 2026.',
  });

  return {
    schemaVersion: '2.0.0',
    silo: 'nam-phai',
    targetYear: 2026,
    precision: 'FULL_2_CHART',
    personA: {
      label: 'Lê Minh Khôi',
      gender: 'male',
      lunarYearCanChiVi: 'Nhâm Thân',
      cucNameVi: 'Kim tứ cục',
      napAmVi: 'Kiếm Phong Kim',
      archetypeId: 'TU_PHU_VU_TUONG',
      archetypeLabelVi: 'Tử Phủ Vũ Tướng',
      menhBranchVi: 'Dần',
      menhMajorStars: ['Tử Vi', 'Thiên Phủ'],
      phuTheMajorStars: ['Thất Sát'],
      phucDucMajorStars: ['Vũ Khúc'],
      quanLocMajorStars: ['Liêm Trinh'],
      taiBachMajorStars: ['Thiên Tướng'],
      phuMauMajorStars: ['Thái Dương'],
      tuTucMajorStars: ['Thiên Cơ'],
      noBocMajorStars: ['Thiên Lương'],
      huynhDeMajorStars: ['Thái Âm'],
      dayMasterVi: 'Bính',
      dayMasterElementVi: 'Hỏa',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Mộc',
      activeDaiHanRange: '34–43 tuổi',
      activeDaiHanPalaceName: 'Điền Trạch',
    },
    personB: {
      label: 'Phạm Ngọc Hân',
      gender: 'female',
      lunarYearCanChiVi: 'Giáp Tuất',
      cucNameVi: 'Hỏa lục cục',
      napAmVi: 'Sơn Đầu Hỏa',
      archetypeId: 'CO_NGUYET_DONG_LUONG',
      archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
      menhBranchVi: 'Ngọ',
      menhMajorStars: ['Thiên Cơ', 'Thiên Lương'],
      phuTheMajorStars: ['Thái Âm'],
      phucDucMajorStars: ['Thiên Đồng'],
      quanLocMajorStars: ['Thái Dương'],
      taiBachMajorStars: ['Cự Môn'],
      phuMauMajorStars: ['Tử Vi'],
      tuTucMajorStars: ['Thiên Phủ'],
      noBocMajorStars: ['Tham Lang'],
      huynhDeMajorStars: ['Phá Quân'],
      dayMasterVi: 'Tân',
      dayMasterElementVi: 'Kim',
      dungThanElementVi: 'Mộc',
      hyThanElementVi: 'Thủy',
      activeDaiHanRange: '32–41 tuổi',
      activeDaiHanPalaceName: 'Quan Lộc',
    },
    palaceSuperposition: {
      aMenhInBPalace: 'Phu Thê (Dần)',
      aThanInBPalace: 'Quan Lộc (Ngọ)',
      bMenhInAPalace: 'Phúc Đức (Ngọ)',
      bThanInAPalace: 'Tài Bạch (Tuất)',
      menhBranchRelationVi: 'Tam Hợp (Dần – Ngọ)',
      notesVi: ['Mệnh đôi bên nằm thế Tam Hợp, dễ đồng nhịp mục tiêu dài hạn.'],
    },
    crossPhiHoaFlights: [
      {
        direction: 'A_TO_B',
        fromPersonLabel: 'Lê Minh Khôi',
        toPersonLabel: 'Phạm Ngọc Hân',
        stemIndex: 0,
        stemVi: 'Giáp',
        transform: 'Hóa Lộc',
        starName: 'Liêm Trinh',
        targetBranchIndex: 6,
        targetBranchVi: 'Ngọ',
        targetPalaceName: 'Mệnh',
        impact: 'CAT',
        sourceLayer: 'CUNG_MENH',
        sourcePalaceName: 'Mệnh',
        noteVi: 'Lê Minh Khôi phóng Hóa Lộc nhập Mệnh của Phạm Ngọc Hân.',
      },
      {
        direction: 'B_TO_A',
        fromPersonLabel: 'Phạm Ngọc Hân',
        toPersonLabel: 'Lê Minh Khôi',
        stemIndex: 2,
        stemVi: 'Bính',
        transform: 'Hóa Khoa',
        starName: 'Văn Xương',
        targetBranchIndex: 2,
        targetBranchVi: 'Dần',
        targetPalaceName: 'Phúc Đức',
        impact: 'CAT',
        sourceLayer: 'SINH_NIEN',
        sourcePalaceName: 'Sinh Niên',
        noteVi: 'Phạm Ngọc Hân phóng Hóa Khoa nhập Phúc Đức của Lê Minh Khôi.',
      },
    ],
    honNhan: makeEval('HON_NHAN', 86, 'Hôn nhân đạt 86/100 điểm — tương trợ sâu.'),
    hopTac: makeEval('HOP_TAC', 82, 'Hợp tác đạt 82/100 điểm — phối hợp chắc tay.'),
    chaMeConCai: makeEval('CHA_ME_CON_CAI', 79, 'Cha mẹ – Con cái đạt 79/100 điểm.'),
    banBeDongNghiep: makeEval('BAN_BE_DONG_NGHIEP', 88, 'Bạn bè – Đồng nghiệp đạt 88/100 điểm.'),
  };
}

describe('Track VM-1 — Inline Hợp Bàn 2 Lá Số Studio & Clean Navigation', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders full-page inline HopBanWorkspace inside ExtendedToolsTab hop-ban without popup wall or duplicate share box', async () => {
    const profileA = makeSyntheticProfile();
    const profileB = makeSyntheticPartner();
    const bundle = createMockBundle('saigon-1968');

    render(
      <ExtendedToolsTab
        activeSubTab="hop-ban"
        profile={profileA}
        savedProfiles={[profileA, profileB]}
        initialPartnerProfile={profileB}
        bundle={bundle}
        rectification={null}
        rectError={null}
        userAge={34}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedToReading={vi.fn()}
        onOpenSavedProfiles={vi.fn()}
        savedCount={2}
      />,
    );

    const workspace = await screen.findByTestId('hopban-inline-workspace');
    expect(workspace).toBeTruthy();

    // Zero modal backdrop/dialog chrome or close button when rendered inline
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: /Đóng cửa sổ Hợp bàn/i })).toBeNull();

    // Legacy 5-button share/export utility box is completely gone
    expect(screen.queryByText(/Hợp Bàn 2 Lá Số & Xuất Ấn Bản/i)).toBeNull();
    expect(screen.queryByText(/Lưu Ảnh Lá Số Rõ Nét/i)).toBeNull();
    expect(screen.queryByText(/Chia sẻ liên kết riêng tư/i)).toBeNull();
    expect(screen.queryByTestId('tools-copy-ai-prompt-btn')).toBeNull();
    expect(screen.queryByText(/Hợp Bàn Vợ Chồng · Đối Tác/i)).toBeNull();

    // Editorial header & 4-mode relationship tabs render immediately inline
    expect(screen.getByText(/HỢP BÀN 2 LÁ SỐ · TỬ VI × BÁT TỰ × PHI TỨ HÓA/i)).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 1, name: /Đối Chiếu Độ Hòa Hợp 2 Lá Số/i }),
    ).toBeTruthy();
    expect(screen.getByTestId('hopban-mode-preset-HON_NHAN').textContent).toContain('Hôn Nhân / Vợ Chồng');
    expect(screen.getByTestId('hopban-mode-preset-HOP_TAC').textContent).toContain('Hợp Tác / Kinh Doanh');
    expect(screen.getByTestId('hopban-mode-preset-CHA_ME_CON_CAI').textContent).toContain('Cha Mẹ – Con Cái');
    expect(screen.getByTestId('hopban-mode-preset-BAN_BE_DONG_NGHIEP').textContent).toContain('Bạn Bè / Đồng Nghiệp');

    // Person A & Person B pre-populated side by side + Đổi chiều A ↔ B swaps cleanly
    expect((document.getElementById('hopban-a-name') as HTMLInputElement).value).toBe('Lê Minh Khôi');
    expect((document.getElementById('hopban-b-name') as HTMLInputElement).value).toBe('Phạm Ngọc Hân');

    const swapBtn = screen.getByTestId('hopban-swap-ab-btn');
    expect(swapBtn.textContent).toContain('Đổi chiều A ↔ B');
    fireEvent.click(swapBtn);

    expect((document.getElementById('hopban-a-name') as HTMLInputElement).value).toBe('Phạm Ngọc Hân');
    expect((document.getElementById('hopban-b-name') as HTMLInputElement).value).toBe('Lê Minh Khôi');
  });

  it('computes and renders full inline synastry report with score ring, superposition, Bát Tự resonance, 4-layer Phi Tứ Hóa, and zero Sparkles', async () => {
    const fetchSpy = vi
      .spyOn(apiClient, 'fetchHopBan')
      .mockResolvedValue(makeMockSynastryReport() as never);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    const profileA = makeSyntheticProfile();
    const profileB = makeSyntheticPartner();

    const { container } = render(
      <HopBanWorkspace
        inline={true}
        currentProfile={profileA}
        savedProfiles={[profileA, profileB]}
        initialPartnerProfile={profileB}
      />,
    );

    // Choose Hợp Tác / Kinh Doanh before computing
    fireEvent.click(screen.getByTestId('hopban-mode-preset-HOP_TAC'));
    fireEvent.click(screen.getByTestId('run-hopban-btn'));

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    expect(fetchSpy.mock.calls[0]![0].mode).toBe('HOP_TAC');

    expect(await screen.findByTestId('hopban-report-view')).toBeTruthy();
    expect(screen.getByTestId('hopban-score-ring')).toBeTruthy();
    expect(screen.getByTestId('hopban-palace-superposition').textContent).toContain('Tam Hợp (Dần – Ngọ)');

    const baziCard = screen.getByTestId('hopban-bazi-resonance-card');
    expect(baziCard.textContent).toContain('Thiên Hợp Địa Hợp');
    expect(baziCard.textContent).toContain('Tam Hình');
    expect(baziCard.textContent).toContain('Dụng Thần Thủy – Mộc');

    expect(screen.getByTestId('hopban-phi-hoa-group-a-to-b')).toBeTruthy();
    expect(screen.getByTestId('hopban-phi-hoa-group-b-to-a')).toBeTruthy();

    fireEvent.click(screen.getByTestId('hopban-copy-summary-btn'));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByTestId('hopban-print-summary-btn'));
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Zero Sparkles SVG in DOM and source files
    expect(container.querySelector('.lucide-sparkles')).toBeNull();
    const workspaceSrc = readFileSync(
      resolve(process.cwd(), 'src/components/HopBanWorkspace.tsx'),
      'utf8',
    );
    const modalSrc = readFileSync(
      resolve(process.cwd(), 'src/components/HopBanModal.tsx'),
      'utf8',
    );
    expect(workspaceSrc).not.toContain('Sparkles');
    expect(modalSrc).not.toContain('Sparkles');
  });

  it('keeps HopBanModal 100% backward-compatible as a dialog', () => {
    const onClose = vi.fn();
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={makeSyntheticProfile()}
            initialPartnerProfile={makeSyntheticPartner()}
            savedProfiles={[]}
            onClose={onClose}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(within(dialog).getByRole('heading', { name: /Hợp Bàn Đôi Bên/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Đóng cửa sổ Hợp bàn 2 lá số/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('organizes StudioShell Công cụ menu into 3 crisp groups, wires onOpenWest, distinguishes Kỳ Môn icon, and removes duplicate AI Agents from Utility popover', () => {
    mockViewport(true);
    const onOpenWest = vi.fn();
    const onSelectView = vi.fn();
    const profile = makeSyntheticProfile();

    const { rerender } = render(
      <StudioShell
        theme="son-mai"
        audioPlaying={false}
        activeView={'la-so' as StudioWorkspaceView}
        mobileActiveTab="luan-giai"
        profile={profile}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onToggleAudio={vi.fn()}
        onNavigateHome={vi.fn()}
        onOpenWest={onOpenWest}
        onOpenGlossary={vi.fn()}
        onOpenShare={vi.fn()}
        onOpenPoster={vi.fn()}
        onSelectView={onSelectView}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>Canvas</div>
      </StudioShell>,
    );

    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));

    // 3 crisp groups
    expect(screen.getByText('Mệnh Lý & Luận Giải')).toBeTruthy();
    expect(screen.getByText('Chiêm Đoán & Trạch Nhật')).toBeTruthy();
    expect(screen.getByText('Mở Rộng & Hệ Sinh Thái')).toBeTruthy();

    // Kỳ Môn uses Grid3X3 icon distinct from Khảo Giờ Sinh's Compass icon
    const qimenBtn = screen.getByTestId('studio-tool-item-ky-mon');
    const khaoGioBtn = screen.getByTestId('studio-tool-item-khao-gio');
    expect(qimenBtn.querySelector('.lucide-grid-3x3')).not.toBeNull();
    expect(khaoGioBtn.querySelector('.lucide-compass')).not.toBeNull();

    // West Astrology item appears when onOpenWest is provided and triggers callback
    const westBtn = screen.getByTestId('studio-tool-item-west');
    expect(westBtn.textContent).toContain('Chiêm Tinh Tây Phương & Vedic');
    fireEvent.click(westBtn);
    expect(onOpenWest).toHaveBeenCalledTimes(1);

    // Utility menu keeps Share/Poster/Glossary and drops duplicate AI Agents link
    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    expect(screen.getByTestId('studio-utility-share-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-utility-poster-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-utility-glossary-btn')).toBeTruthy();
    expect(screen.queryByTestId('studio-utility-agents-link')).toBeNull();

    // When onOpenWest is omitted, West menu item is hidden
    rerender(
      <StudioShell
        theme="son-mai"
        audioPlaying={false}
        activeView={'la-so' as StudioWorkspaceView}
        mobileActiveTab="luan-giai"
        profile={profile}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onToggleAudio={vi.fn()}
        onNavigateHome={vi.fn()}
        onOpenGlossary={vi.fn()}
        onSelectView={onSelectView}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>Canvas</div>
      </StudioShell>,
    );
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    expect(screen.queryByTestId('studio-tool-item-west')).toBeNull();
  });

  it('allows standalone Kỳ Môn without a birth date in EastApp and removes vm-print-hide from Trạch Nhật & Kỳ Môn wrappers', async () => {
    mockViewport(true);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 503 })),
    );

    // 1. Standalone /vi/east?tab=ky-mon without birth date opens Qimen directly (no onboarding wall!)
    window.history.replaceState(null, '', '/vi/east?tab=ky-mon');
    render(<EastApp route="studio" onNavigatePath={vi.fn()} onOpenWest={vi.fn()} />);

    expect(screen.queryByTestId('birth-profile-onboarding-card')).toBeNull();
    expect(await screen.findByTestId('qimen-panel', {}, { timeout: 10000 })).toBeTruthy();

    // 2. Source guard: chon-ngay and ky-mon wrappers in ExtendedToolsTab are printable (no vm-print-hide) and dead Step2Rectification block is removed
    const extSrc = readFileSync(
      resolve(process.cwd(), 'src/components/expert/ExtendedToolsTab.tsx'),
      'utf8',
    );
    expect(extSrc).not.toContain('Step2Rectification');
    expect(extSrc).not.toMatch(/subTab === 'chon-ngay'[\s\S]{0,120}vm-print-hide/);
    expect(extSrc).not.toMatch(/subTab === 'ky-mon'[\s\S]{0,120}vm-print-hide/);
  }, 15000);

  it('routes Landing onOpenHopBan to full-page /vi/east Hợp Bàn when a birth profile already exists', async () => {
    mockViewport(true);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const onNavigatePath = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/thien-thoi') {
          return new Response(JSON.stringify({ solarDate: '2026-06-15', shichenBranch: 5 }), { status: 200 });
        }
        return new Response(JSON.stringify(createMockBundle('saigon-1968')), { status: 200 });
      }),
    );

    // Seed a synthetic birth profile in URL hash so hasRealBirthDate === true on Landing
    window.history.replaceState(
      null,
      '',
      '/#g=male&y=1992&m=5&d=14&h=9&min=30&hmode=EXACT_TIME&hs=entered&loc=Ha+Noi',
    );
    render(<EastApp route="landing" onNavigatePath={onNavigatePath} onOpenWest={vi.fn()} />);

    fireEvent.click(screen.getByTestId('landing-tool-hop-ban'));
    expect(onNavigatePath).toHaveBeenCalledWith('/vi/east');
    // Should route to full-page studio, NOT pop open the fallback modal
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
